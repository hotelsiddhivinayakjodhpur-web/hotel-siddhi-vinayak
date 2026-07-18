/**
 * POST /api/inquiry — Booking Inquiry / Lead capture.
 *
 * Pipeline: validate → score → persist (Supabase) → email (hotel + guest) →
 * integration hooks (WhatsApp / Reception AI) → respond.
 *
 * DESIGN RULES
 * • This is NOT a booking engine. It never contacts Stayflexi, never checks
 *   availability, and never rejects an inquiry for being "sold out". 1 room or
 *   20 rooms, 2 guests or 60 guests — everything is accepted.
 * • Only the 7 mandatory fields are enforced. Everything else is optional.
 * • Guest-first failure policy: once the lead is captured we return success even
 *   if email/integrations fail, so a downstream outage never costs a lead. Every
 *   sub-result is reported in the response and written to the structured log.
 * • Every attempt is logged (accepted, rejected, spam) for debugging.
 */
import { NextResponse } from "next/server";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { InquiryInput } from "@/lib/inquiry/types";
import { nightsBetween } from "@/lib/inquiry/types";
import { buildRow, saveInquiry, toInquiry, isStoreConfigured } from "@/lib/inquiry/store";
import { sendHotelNotification, sendGuestConfirmation } from "@/lib/inquiry/email";
import { dispatchIntegrations } from "@/lib/inquiry/integrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ── Spam control ──
const RATE_LIMIT_MAX = 3;            // submissions per IP per window
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const attempts = new Map<string, number[]>();

/** Structured log line — one per attempt, whatever the outcome. */
function log(event: string, data: Record<string, unknown>) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), scope: "inquiry", event, ...data }));
}

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") || "";
  return (fwd.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
}

/** Store a salted hash, never the raw IP (privacy by design). */
function hashIp(ip: string): string {
  return createHash("sha256").update(`hsv:${ip}`).digest("hex").slice(0, 32);
}

function parseUA(ua: string): { device_type: string; browser: string; os: string } {
  const s = ua.toLowerCase();
  const device_type = /ipad|tablet/.test(s) ? "tablet" : /mobi|android|iphone/.test(s) ? "mobile" : "desktop";
  const browser =
    /edg\//.test(s) ? "Edge" : /opr\/|opera/.test(s) ? "Opera" :
    /chrome\//.test(s) && !/edg\//.test(s) ? "Chrome" :
    /safari/.test(s) && !/chrome/.test(s) ? "Safari" : /firefox/.test(s) ? "Firefox" : "Other";
  const os =
    /windows/.test(s) ? "Windows" : /android/.test(s) ? "Android" :
    /iphone|ipad|ios/.test(s) ? "iOS" : /mac os/.test(s) ? "macOS" :
    /linux/.test(s) ? "Linux" : "Other";
  return { device_type, browser, os };
}

/** Stateless HMAC challenge — no external CAPTCHA service or keys required. */
function challengeSecret(): string | null {
  return process.env.INQUIRY_CHALLENGE_SECRET || process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || null;
}
function signChallenge(answer: number, secret: string): string {
  return createHmac("sha256", secret).update(`chal:${answer}`).digest("hex");
}
function makeChallenge(secret: string) {
  // Deterministic per-minute pair; trivial for a human, costly for naive bots.
  const a = 2 + (Math.floor(Date.now() / 60000) % 7);
  const b = 3 + (Math.floor(Date.now() / 37000) % 6);
  return { question: `What is ${a} + ${b}?`, token: signChallenge(a + b, secret) };
}
function verifyChallenge(answer: unknown, token: unknown, secret: string): boolean {
  const n = Number(answer);
  if (!Number.isFinite(n) || typeof token !== "string") return false;
  const expected = Buffer.from(signChallenge(n, secret));
  const got = Buffer.from(token);
  return expected.length === got.length && timingSafeEqual(expected, got);
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const hits = (attempts.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  hits.push(now);
  attempts.set(ip, hits);
  if (attempts.size > 5000) attempts.clear(); // cheap unbounded-growth guard
  return hits.length > RATE_LIMIT_MAX;
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  const ipHash = hashIp(ip);
  const ua = req.headers.get("user-agent") || "";
  const geo_country = req.headers.get("x-vercel-ip-country") || undefined;
  const geo_city = (() => {
    const c = req.headers.get("x-vercel-ip-city");
    return c ? decodeURIComponent(c) : undefined;
  })();

  let raw: Partial<InquiryInput> & Record<string, unknown>;
  try {
    raw = await req.json();
  } catch {
    log("rejected", { reason: "invalid_json", ipHash });
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  // ── Honeypot: bots fill the hidden field. Accept silently, store nothing. ──
  if (typeof raw.company_website === "string" && raw.company_website.trim()) {
    log("spam_honeypot", { ipHash });
    return NextResponse.json({ ok: true, leadId: null });
  }

  // ── Rate limit → escalate to a challenge rather than a hard block, so a
  //    genuine guest on a shared IP is never permanently locked out. ──
  const secret = challengeSecret();
  if (rateLimited(ip)) {
    if (secret && verifyChallenge(raw.challenge_answer, raw.challenge_token, secret)) {
      log("challenge_passed", { ipHash });
    } else if (secret) {
      log("challenge_required", { ipHash });
      return NextResponse.json({ ok: false, requiresChallenge: true, challenge: makeChallenge(secret) }, { status: 429 });
    } else {
      // No secret configured — fail OPEN. Never lose a real inquiry to config gaps.
      log("rate_limit_open", { ipHash, note: "INQUIRY_CHALLENGE_SECRET unset" });
    }
  }

  // ── Validate ONLY the mandatory fields. Never validate availability. ──
  const errors: Record<string, string> = {};
  const full_name = String(raw.full_name ?? "").trim();
  const mobileDigits = String(raw.mobile ?? "").replace(/[^\d]/g, "");
  const checkin = String(raw.checkin ?? "").trim();
  const checkout = String(raw.checkout ?? "").trim();
  const rooms = Math.trunc(Number(raw.rooms));
  const adults = Math.trunc(Number(raw.adults));

  if (full_name.length < 2) errors.full_name = "Please enter your full name.";
  if (mobileDigits.length < 10) errors.mobile = "Please enter a valid mobile number.";
  if (!checkin) errors.checkin = "Please choose a check-in date.";
  if (!checkout) errors.checkout = "Please choose a check-out date.";
  if (checkin && checkout && nightsBetween(checkin, checkout) < 1) errors.checkout = "Check-out must be after check-in.";
  if (!Number.isFinite(rooms) || rooms < 1) errors.rooms = "Please select the number of rooms.";
  if (!Number.isFinite(adults) || adults < 1) errors.adults = "Please select the number of adults.";
  if (raw.consent !== true) errors.consent = "Please confirm the declaration to continue.";

  if (Object.keys(errors).length) {
    log("rejected", { reason: "validation", fields: Object.keys(errors), ipHash });
    return NextResponse.json({ ok: false, errors }, { status: 422 });
  }

  const input: InquiryInput = {
    ...(raw as InquiryInput),
    full_name,
    mobile: mobileDigits.length === 10 ? `91${mobileDigits}` : mobileDigits,
    checkin,
    checkout,
    rooms,
    adults,
    consent: true,
  };

  // ── Persist ──
  const row = buildRow(input, { ip_hash: ipHash, user_agent: ua, geo_country, geo_city });
  const uaBits = parseUA(ua);
  row.device_type = row.device_type || uaBits.device_type;
  row.browser = row.browser || uaBits.browser;
  row.os = row.os || uaBits.os;

  const saved = await saveInquiry(row);

  if (!saved.ok) {
    // Storage failed. The lead is STILL captured in the structured log so it can
    // be recovered, and we still try to notify the hotel by email.
    log("store_failed", { error: saved.error, ipHash, configured: isStoreConfigured(), lead: row });
    const fallback = toInquiry(input, row, `HSV-UNSAVED-${Date.now().toString(36).toUpperCase()}`);
    const mail = await sendHotelNotification(fallback).catch(() => ({ ok: false }));
    return NextResponse.json(
      { ok: true, leadId: null, stored: false, notified: mail.ok, degraded: true },
      { status: 200 },
    );
  }

  const inquiry = toInquiry(input, row, saved.leadId);
  log("accepted", {
    leadId: inquiry.lead_id, tier: inquiry.lead_tier, priority: inquiry.inquiry_priority,
    rooms: inquiry.rooms, guests: inquiry.total_guests, nights: inquiry.nights,
    estRevenue: inquiry.estimated_revenue, ipHash, device: row.device_type, browser: row.browser,
  });

  // ── Notify: email + future integrations. Never block the guest on these. ──
  const [hotelMail, guestMail, integrations] = await Promise.all([
    sendHotelNotification(inquiry).catch((e) => ({ ok: false, error: String(e) })),
    sendGuestConfirmation(inquiry).catch((e) => ({ ok: false, error: String(e) })),
    dispatchIntegrations(inquiry).catch((e) => ({ whatsapp: false, receptionAI: false, error: String(e) })),
  ]);

  log("notified", {
    leadId: inquiry.lead_id,
    hotelEmail: hotelMail.ok, guestEmail: guestMail.ok,
    integrations,
  });

  return NextResponse.json({
    ok: true,
    leadId: inquiry.lead_id,
    status: inquiry.status,
    stored: true,
    lead: {
      lead_id: inquiry.lead_id,
      lead_score: inquiry.lead_score,
      lead_tier: inquiry.lead_tier,
      inquiry_priority: inquiry.inquiry_priority,
      estimated_revenue: inquiry.estimated_revenue,
      nights: inquiry.nights,
      total_guests: inquiry.total_guests,
    },
    email: { hotel: hotelMail.ok, guest: guestMail.ok },
  });
}
