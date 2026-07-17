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
  // Legacy alias fired ALONGSIDE booking_widget_open during the migration window,
  // so any existing GA4 Key Event / Google Ads conversion still bound to the old
  // `book_now` name keeps receiving data until it is re-pointed. Remove once the
  // Ads/Key-Event config references booking_widget_open.
  BOOK_NOW_LEGACY: "book_now",
  CONTACT_FORM_SUBMIT: "contact_form_submit",
  GENERATE_LEAD: "generate_lead", // GA4 recommended event (lead-gen)
  VIEW_ROOMS: "view_rooms",
  // ── Macro conversions ──
  // booking_started is the client-observable "engine launched" step (fired on the
  // Book Now click, since the engine opens in a new tab). booking_completed /
  // purchase / revenue are Stayflexi-signalled ONLY and never synthesised.
  BOOKING_STARTED: "booking_started",
  BOOKING_COMPLETED: "booking_completed",
  BOOKING_CONFIRMED: "booking_confirmed",
  PURCHASE: "purchase", // GA4 standard ecommerce event (real Stayflexi signal only)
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

/** page_location + page_title for the current page (empty on the server). */
export function pageCtx(): { page_location?: string; page_title?: string } {
  if (typeof window === "undefined") return {};
  return { page_location: window.location.href, page_title: document.title };
}

/**
 * Best-effort human label for where a clicked element lives — used for
 * `button_location` / `booking_source`. Prefers an explicit
 * data-analytics-location attribute, then falls back to DOM landmarks so most
 * CTAs are labelled without touching every component.
 */
export function domLocation(el: Element | null): string {
  if (!el) return "content";
  const explicit = el.closest<HTMLElement>("[data-analytics-location]");
  if (explicit?.dataset.analyticsLocation) return explicit.dataset.analyticsLocation;
  if (el.closest("header")) return "header";
  if (el.closest("footer")) return "footer";
  const navEl = el.closest("nav[aria-label]");
  if (navEl) {
    const l = (navEl.getAttribute("aria-label") || "").toLowerCase();
    if (l.includes("quick booking")) return "sticky_bar";
    if (l.includes("mobile")) return "mobile_menu";
    if (l.includes("primary")) return "header";
    return l.replace(/\s+/g, "_");
  }
  const sec = el.closest("section[aria-label]");
  if (sec) return (sec.getAttribute("aria-label") || "content").toLowerCase().replace(/\s+/g, "_");
  return "content";
}
