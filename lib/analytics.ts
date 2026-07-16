/**
 * Shared analytics layer — ONE event taxonomy for the whole site so the
 * Website / SEO / Analytics / Google Ads layers and any dashboard read the same
 * names. GA4-compliant (snake_case), DebugView + Realtime compatible.
 *
 * Duplicate-safety: `trackEvent` de-dupes an identical event+target fired inside
 * DEDUPE_WINDOW_MS (double-clicks, re-entrant listeners, StrictMode remounts).
 * Macro/revenue events additionally de-dupe *permanently* per booking id.
 *
 * Honesty rule: booking/revenue events are ONLY emitted from real Stayflexi
 * signals. Nothing here fabricates a booking.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    fbq?: (...args: unknown[]) => void;
  }
}

export const GA_EVENTS = {
  // ── Micro conversions (observable on this site) ──
  PHONE_CLICK: "phone_click",
  WHATSAPP_CLICK: "whatsapp_click",
  EMAIL_CLICK: "email_click",
  DIRECTIONS_CLICK: "directions_click",
  BOOKING_WIDGET_OPEN: "booking_widget_open",
  CONTACT_FORM_SUBMIT: "contact_form_submit",
  VIEW_ROOMS: "view_rooms",
  // ── Macro conversions (Stayflexi-signalled ONLY — never synthesised) ──
  BOOKING_STARTED: "booking_started",
  BOOKING_COMPLETED: "booking_completed",
  BOOKING_CONFIRMED: "booking_confirmed",
  REVENUE_RECEIVED: "revenue_received",
} as const;

const DEDUPE_WINDOW_MS = 1000;
const recent = new Map<string, number>();

/** Fire a GA4 event. Returns false if suppressed (no gtag yet, or duplicate). */
export function trackEvent(name: string, params: Record<string, unknown> = {}): boolean {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return false;
  const target = String(params.link_url ?? params.transaction_id ?? "");
  const key = `${name}|${target}`;
  const now = Date.now();
  const last = recent.get(key);
  if (last !== undefined && now - last < DEDUPE_WINDOW_MS) return false; // duplicate-safe
  recent.set(key, now);
  window.gtag("event", name, params);
  return true;
}

/**
 * Permanent (per-browser-session) guard so a refresh/back-navigation on a
 * booking-confirmation URL can never double-count a booking or its revenue.
 */
export function oncePerBooking(bookingId: string, scope: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const key = `hsv:${scope}:${bookingId}`;
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
    return true;
  } catch {
    return true; // storage blocked — fall back to the in-memory dedupe only
  }
}

/** Coerce a value to a finite positive number, else undefined (never guess). */
export function toAmount(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}
