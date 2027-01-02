/**
 * Booking Inquiry email delivery via Resend (server-only).
 *
 *   1) Hotel notification  → every inquiry, every field.
 *   2) Guest confirmation  → only when the guest supplied an email.
 *
 * Uses the Resend REST API over `fetch` — no npm dependency, nothing on the
 * client. The API key is read from the environment and NEVER hardcoded.
 *
 * Fail-safe by design: if RESEND_API_KEY is absent (or Resend errors), these
 * functions return {ok:false, skipped} instead of throwing, so a missing key can
 * never break the form, the API response, or the guest's experience.
 *
 * Modular on purpose — `renderHotelEmail` / `renderGuestEmail` are pure
 * functions, so the same templates can later be reused by CRM, WhatsApp AI or
 * the CEO Dashboard without touching the send path.
 */
import "server-only";
import type { BookingInquiry } from "./types";
import { site } from "@/lib/config";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
export const HOTEL_INBOX = "hotelsiddhivinayakjodhpur@gmail.com";

/** Set RESEND_FROM to an address on a domain verified in Resend. */
const FROM = process.env.RESEND_FROM || "Hotel Siddhi Vinayak <onboarding@resend.dev>";

export type MailResult = { ok: boolean; skipped?: boolean; error?: string; id?: string };

const GOLD = "#C9A227";
const INK = "#1A1410";
const SAND = "#F5EFE6";

export const esc = (v: unknown): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const val = (v: unknown): string => {
  if (Array.isArray(v)) return v.length ? esc(v.join(", ")) : "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  const s = String(v ?? "").trim();
  return s.length ? esc(s) : "—";
};

const fmtDate = (iso?: string): string => {
  if (!iso) return "—";
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return esc(iso);
  return new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const fmtDateTime = (iso?: string): string => {
  const t = Date.parse(iso || "");
  if (!Number.isFinite(t)) return "—";
  return new Date(t).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " IST";
};

const inr = (n: number): string => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** One label/value row. */
export const row = (label: string, value: string): string => `
  <tr>
    <td style="padding:9px 14px;border-bottom:1px solid #ece5d8;color:#6b6154;font-size:13px;width:44%;">${esc(label)}</td>
    <td style="padding:9px 14px;border-bottom:1px solid #ece5d8;color:${INK};font-size:14px;font-weight:600;">${value}</td>
  </tr>`;

export const section = (title: string, rows: string): string => `
  <tr><td style="padding:22px 22px 8px;">
    <div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:${GOLD};font-weight:700;">${esc(title)}</div>
  </td></tr>
  <tr><td style="padding:0 14px 6px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#fff;border:1px solid #ece5d8;border-radius:10px;overflow:hidden;">${rows}</table>
  </td></tr>`;

export const shell = (title: string, preheader: string, body: string): string => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${SAND};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SAND};padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:${SAND};border-radius:14px;overflow:hidden;box-shadow:0 2px 18px rgba(26,20,16,.10);">
    <tr><td style="background:${INK};padding:26px 22px;text-align:center;">
      <div style="font-size:22px;font-weight:700;color:${GOLD};letter-spacing:.02em;">Hotel Siddhi Vinayak</div>
      <div style="font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#d9cfc0;margin-top:6px;">Jodhpur · Rajasthan</div>
    </td></tr>
    ${body}
    <tr><td style="background:${INK};padding:18px 22px;text-align:center;color:#b9b0a4;font-size:11px;line-height:1.7;">
      ${esc(site.address.street)}, ${esc(site.address.locality)}, ${esc(site.address.region)} ${esc(site.address.postalCode)}<br>
      ${esc(site.phone)} · <a href="mailto:${HOTEL_INBOX}" style="color:${GOLD};text-decoration:none;">${HOTEL_INBOX}</a><br>
      <a href="${esc(site.url)}" style="color:${GOLD};text-decoration:none;">${esc(site.url.replace(/^https?:\/\//, ""))}</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;

/** Hotel-facing notification — every captured field. */
export function renderHotelEmail(q: BookingInquiry): { subject: string; html: string } {
  const tierColor =
    q.lead_tier === "VIP" ? "#8E2DE2" : q.lead_tier === "Hot" ? "#D64545" :
    q.lead_tier === "Warm" ? "#E08A1E" : "#5B7C5B";

  const body = `
    <tr><td style="padding:22px 22px 4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td>
            <div style="font-size:19px;font-weight:700;color:${INK};">New Booking Inquiry</div>
            <div style="font-size:13px;color:#6b6154;margin-top:3px;">Inquiry <strong style="color:${INK};">#${esc(q.lead_id)}</strong> · ${fmtDateTime(q.created_at)}</div>
          </td>
          <td align="right" style="vertical-align:top;">
            <span style="display:inline-block;background:${tierColor};color:#fff;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:6px 12px;border-radius:999px;">${esc(q.lead_tier)}</span>
          </td>
        </tr>
      </table>
      <div style="margin-top:14px;padding:12px 14px;background:#fff;border-left:3px solid ${GOLD};border-radius:8px;font-size:13px;color:#4a423a;">
        <strong>Priority:</strong> ${esc(q.inquiry_priority)} &nbsp;·&nbsp;
        <strong>Lead score:</strong> ${q.lead_score}/100 &nbsp;·&nbsp;
        <strong>Est. value:</strong> ${inr(q.estimated_revenue)}
        <div style="margin-top:6px;color:#8a8073;font-size:11px;">Estimate is an internal triage heuristic only — not a quotation. Confirm availability and rates before replying.</div>
      </div>
    </td></tr>

    ${section("Guest", `
      ${row("Full Name", val(q.full_name))}
      ${row("Mobile", val(q.mobile))}
      ${row("WhatsApp", val(q.whatsapp))}
      ${row("Email", val(q.email))}
      ${row("City", val(q.city))}
      ${row("State", val(q.state))}
      ${row("Country", val(q.country))}
      ${row("PIN Code", val(q.pin_code))}
    `)}

    ${section("Stay", `
      ${row("Check-in", fmtDate(q.checkin))}
      ${row("Check-out", fmtDate(q.checkout))}
      ${row("Nights", val(q.nights))}
      ${row("Flexible Dates", val(q.flexible_dates))}
      ${row("Arrival Time", val(q.arrival_time))}
      ${row("Preferred Check-in", val(q.preferred_checkin_time))}
      ${row("Preferred Check-out", val(q.preferred_checkout_time))}
    `)}

    ${section("Rooms & Guests", `
      ${row("Rooms Required", val(q.rooms))}
      ${row("Adults", val(q.adults))}
      ${row("Children", val(q.children))}
      ${row("Child Ages", val(q.child_ages))}
      ${row("Senior Citizens", val(q.senior_citizens))}
      ${row("Total Guests", val(q.total_guests))}
      ${row("Booking Category", val(q.booking_category))}
      ${row("Room Preference", val(q.room_preference))}
      ${row("Meal Plan", val(q.meal_plan))}
    `)}

    ${section("Requirements", `
      ${row("Transportation", val(q.transportation))}
      ${row("Special Occasion", val(q.special_occasion))}
      ${row("Parking", val(q.parking))}
      ${row("Accessibility", val(q.accessibility))}
      ${row("Extra Requirements", val(q.extra_requirements))}
      ${row("Expected Budget", val(q.budget_range))}
    `)}

    ${section("Business", `
      ${row("GST Invoice Required", val(q.gst_required))}
      ${row("Company Name", val(q.company_name))}
      ${row("GST Number", val(q.gst_number))}
    `)}

    ${section("Contact & Source", `
      ${row("Preferred Method", val(q.preferred_contact_method))}
      ${row("Preferred Time", val(q.preferred_contact_time))}
      ${row("How They Found Us", val(q.how_found_us))}
      ${row("UTM Source", val(q.tracking?.utm_source))}
      ${row("UTM Campaign", val(q.tracking?.utm_campaign))}
      ${row("Google Click ID", val(q.tracking?.gclid))}
      ${row("Landing Page", val(q.tracking?.landing_page))}
      ${row("Device", val(q.tracking?.device_type))}
      ${row("Submitted", fmtDateTime(q.created_at))}
    `)}

    ${q.message ? `
    <tr><td style="padding:18px 22px 4px;">
      <div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:${GOLD};font-weight:700;">Guest Message</div>
      <div style="margin-top:8px;padding:14px;background:#fff;border:1px solid #ece5d8;border-radius:10px;color:${INK};font-size:14px;line-height:1.65;white-space:pre-wrap;">${esc(q.message)}</div>
    </td></tr>` : ""}

    <tr><td style="padding:20px 22px 26px;text-align:center;">
      <a href="tel:${esc(q.mobile)}" style="display:inline-block;background:${GOLD};color:${INK};font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;text-decoration:none;margin:4px;">Call ${esc(q.full_name)}</a>
      <a href="https://wa.me/${esc(String(q.whatsapp || q.mobile).replace(/[^\d]/g, ""))}" style="display:inline-block;background:#25D366;color:#fff;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;text-decoration:none;margin:4px;">WhatsApp</a>
    </td></tr>`;

  return {
    subject: `New Website Inquiry - Inquiry #${q.lead_id} · ${q.rooms} room(s) · ${q.total_guests} guest(s) · ${q.lead_tier}`,
    html: shell(`New Inquiry ${q.lead_id}`, `${q.full_name} · ${q.rooms} room(s) · ${fmtDate(q.checkin)}`, body),
  };
}

/** Guest-facing confirmation — reassuring, and explicit that this is NOT a booking. */
export function renderGuestEmail(q: BookingInquiry): { subject: string; html: string } {
  const body = `
    <tr><td style="padding:26px 22px 6px;text-align:center;">
      <div style="font-size:20px;font-weight:700;color:${INK};">Thank you, ${esc(q.full_name)}</div>
      <div style="font-size:14px;color:#6b6154;margin-top:8px;line-height:1.65;">
        We have received your booking inquiry. Our Reservation Team will contact you shortly
        by phone or WhatsApp with the best available quotation.
      </div>
      <div style="margin-top:14px;display:inline-block;background:#fff;border:1px solid ${GOLD};border-radius:999px;padding:8px 18px;font-size:13px;color:${INK};">
        Your Inquiry ID: <strong>${esc(q.lead_id)}</strong>
      </div>
    </td></tr>

    ${section("Your Request", `
      ${row("Check-in", fmtDate(q.checkin))}
      ${row("Check-out", fmtDate(q.checkout))}
      ${row("Nights", val(q.nights))}
      ${row("Rooms", val(q.rooms))}
      ${row("Adults", val(q.adults))}
      ${row("Children", val(q.children))}
      ${row("Total Guests", val(q.total_guests))}
      ${row("Booking Category", val(q.booking_category))}
      ${row("Submitted", fmtDateTime(q.created_at))}
    `)}

    <tr><td style="padding:8px 22px 4px;">
      <div style="padding:14px;background:#fff;border-left:3px solid ${GOLD};border-radius:8px;color:#4a423a;font-size:13px;line-height:1.7;">
        <strong style="color:${INK};">Please note</strong><br>
        • This is a booking <strong>inquiry</strong> — it is not a confirmed reservation.<br>
        • Our team will verify availability and share a quotation.<br>
        • Group bookings may require an advance payment.<br>
        • Special requests are subject to availability.<br>
        • We usually respond within 15–30 minutes during business hours.
      </div>
    </td></tr>

    <tr><td style="padding:20px 22px 26px;text-align:center;">
      <a href="tel:+${esc(site.phoneRaw)}" style="display:inline-block;background:${GOLD};color:${INK};font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;text-decoration:none;margin:4px;">Call the Hotel</a>
      <a href="https://wa.me/${esc(site.whatsapp)}" style="display:inline-block;background:#25D366;color:#fff;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;text-decoration:none;margin:4px;">WhatsApp Us</a>
      <div style="margin-top:12px;font-size:12px;color:#8a8073;">Need it sooner? Call us directly — we're available 24×7.</div>
    </td></tr>`;

  return {
    subject: "Thank you for contacting Hotel Siddhi Vinayak",
    html: shell("Thank you for your inquiry", `Inquiry ${q.lead_id} received — our team will contact you shortly.`, body),
  };
}

export async function send(to: string, subject: string, html: string, replyTo?: string): Promise<MailResult> {
  const key = process.env.RESEND_API_KEY;
  // No key configured → skip silently. The site must keep working regardless.
  if (!key) return { ok: false, skipped: true, error: "resend_not_configured" };

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
      cache: "no-store",
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return { ok: false, error: `resend_${res.status}: ${detail.slice(0, 200)}` };
    }
    const data = (await res.json().catch(() => ({}))) as { id?: string };
    return { ok: true, id: data?.id };
  } catch (e) {
    return { ok: false, error: `resend_exception: ${String(e).slice(0, 160)}` };
  }
}

export function sendHotelNotification(q: BookingInquiry): Promise<MailResult> {
  const { subject, html } = renderHotelEmail(q);
  // reply_to = the guest, so staff can reply straight from the inbox.
  return send(HOTEL_INBOX, subject, html, q.email || undefined);
}

export function sendGuestConfirmation(q: BookingInquiry): Promise<MailResult> {
  if (!q.email) return Promise.resolve({ ok: false, skipped: true, error: "no_guest_email" });
  const { subject, html } = renderGuestEmail(q);
  return send(q.email, subject, html, HOTEL_INBOX);
}
