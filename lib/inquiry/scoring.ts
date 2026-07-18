/**
 * AI lead scoring — deterministic, explainable, and safe.
 *
 * Classifies an inquiry as Normal / Warm / Hot / VIP and derives a priority and
 * an ESTIMATED revenue figure. "Estimated" is the operative word: it is a
 * planning heuristic for triage ordering, NOT a quotation and NOT a real rate.
 * Actual pricing always comes from Stayflexi / the Reservation Team.
 *
 * Rules (per spec): 10+ rooms · 30+ guests · 7+ nights · Wedding · Corporate ·
 * Long Stay · VIP → higher score, higher priority, higher estimated revenue.
 */
import type { InquiryInput, InquiryPriority, LeadTier } from "./types";
import { nightsBetween, totalGuests } from "./types";

/**
 * Indicative nightly room rate used ONLY to rank leads by size.
 * Intentionally conservative and never shown to guests.
 */
const INDICATIVE_ROOM_RATE = 1500;

const HIGH_VALUE_CATEGORIES = new Set([
  "Wedding Guests", "Corporate Booking", "Conference", "Government Booking",
  "VIP Stay", "Long Stay", "Travel Agency",
]);

const VIP_CATEGORIES = new Set(["VIP Stay", "Government Booking"]);

export type ScoreResult = {
  lead_score: number;          // 0–100
  lead_tier: LeadTier;
  inquiry_priority: InquiryPriority;
  estimated_revenue: number;   // INR, indicative only
  reasons: string[];           // human-readable, surfaced to staff
};

export function scoreInquiry(input: InquiryInput): ScoreResult {
  const rooms = Math.max(1, Number(input.rooms) || 1);
  const adults = Math.max(1, Number(input.adults) || 1);
  const children = Math.max(0, Number(input.children) || 0);
  const seniors = Math.max(0, Number(input.senior_citizens) || 0);
  const guests = totalGuests(adults, children, seniors);
  const nights = Math.max(1, nightsBetween(input.checkin, input.checkout));
  const category = (input.booking_category || "").trim();

  let score = 0;
  const reasons: string[] = [];

  // ── Volume: rooms ──
  if (rooms >= 20) { score += 30; reasons.push(`${rooms} rooms (very large group)`); }
  else if (rooms >= 10) { score += 24; reasons.push(`${rooms} rooms (large group)`); }
  else if (rooms >= 5) { score += 15; reasons.push(`${rooms} rooms (group)`); }
  else if (rooms >= 2) { score += 6; reasons.push(`${rooms} rooms`); }

  // ── Volume: guests ──
  if (guests >= 60) { score += 22; reasons.push(`${guests} guests (very large party)`); }
  else if (guests >= 30) { score += 18; reasons.push(`${guests} guests (large party)`); }
  else if (guests >= 10) { score += 10; reasons.push(`${guests} guests`); }

  // ── Length of stay ──
  if (nights >= 30) { score += 20; reasons.push(`${nights} nights (extended stay)`); }
  else if (nights >= 7) { score += 14; reasons.push(`${nights} nights (long stay)`); }
  else if (nights >= 3) { score += 6; reasons.push(`${nights} nights`); }

  // ── Category ──
  if (VIP_CATEGORIES.has(category)) { score += 20; reasons.push(`${category} (VIP segment)`); }
  else if (HIGH_VALUE_CATEGORIES.has(category)) { score += 14; reasons.push(`${category} (high-value segment)`); }

  // ── Commercial intent signals ──
  if (input.gst_required) { score += 5; reasons.push("GST invoice required (business booking)"); }
  if (input.budget_range === "Above ₹5,000") { score += 6; reasons.push("Premium budget band"); }
  if ((input.transportation || []).length > 0) { score += 3; reasons.push("Transport requested"); }
  if (input.special_occasion) { score += 3; reasons.push(`Occasion: ${input.special_occasion}`); }
  if (input.email) { score += 2; reasons.push("Email provided (reachable)"); }

  score = Math.max(0, Math.min(100, score));

  // Indicative value = rooms × nights × rate.
  const estimated_revenue = rooms * nights * INDICATIVE_ROOM_RATE;

  // ── Tier ──
  const isVip =
    VIP_CATEGORIES.has(category) ||
    rooms >= 20 ||
    guests >= 60 ||
    nights >= 30 ||
    estimated_revenue >= 150_000;

  let lead_tier: LeadTier;
  if (isVip) lead_tier = "VIP";
  else if (score >= 45 || rooms >= 10 || guests >= 30 || nights >= 7) lead_tier = "Hot";
  else if (score >= 20 || rooms >= 3 || HIGH_VALUE_CATEGORIES.has(category)) lead_tier = "Warm";
  else lead_tier = "Normal";

  // ── Priority: tier, escalated when arrival is imminent ──
  const daysToArrival = daysUntil(input.checkin);
  let inquiry_priority: InquiryPriority =
    lead_tier === "VIP" ? "Urgent" :
    lead_tier === "Hot" ? "High" :
    lead_tier === "Warm" ? "Medium" : "Low";

  if (daysToArrival !== null && daysToArrival <= 3 && inquiry_priority !== "Urgent") {
    inquiry_priority = inquiry_priority === "High" ? "Urgent" : "High";
    reasons.push(`Arrival in ${daysToArrival} day(s) — time-critical`);
  }

  return { lead_score: score, lead_tier, inquiry_priority, estimated_revenue, reasons };
}

/** Whole days from today until an ISO date; null if unparseable. */
function daysUntil(iso: string): number | null {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return Math.round((t - Date.now()) / 86_400_000);
}
