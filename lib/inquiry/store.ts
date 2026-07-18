/**
 * Booking Inquiry persistence — Supabase `booking_inquiries` (server-only).
 *
 * Uses the PostgREST endpoint over plain `fetch`, matching the existing
 * lib/leads/store.ts KV pattern — no extra npm dependency, nothing shipped to
 * the client. The service-role key bypasses RLS (the table is RLS-on with no
 * policies by design), so this module must NEVER be imported from a client
 * component; "server-only" enforces that at build time.
 *
 * `lead_id` and `status` are assigned by the database (trigger + column
 * default), so ids stay unique and gap-free even under concurrent submissions.
 *
 * This table is completely independent of Stayflexi / Booking / reservation
 * data. Nothing here reads or writes those tables.
 */
import "server-only";
import type { BookingInquiry, InquiryInput } from "./types";
import { nightsBetween, totalGuests } from "./types";
import { scoreInquiry } from "./scoring";

const TABLE = "booking_inquiries";

function credentials(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

/** True when Supabase is configured — lets the API report storage honestly. */
export function isStoreConfigured(): boolean {
  return credentials() !== null;
}

const str = (v: unknown, max = 400): string | null => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s.length ? s : null;
};
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 30) : []);
const int = (v: unknown, min: number, max: number, dflt: number): number => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};

/**
 * Build the DB row. Derived values (nights, total_guests, scoring) are computed
 * server-side and never trusted from the client.
 */
export function buildRow(input: InquiryInput, meta: { ip_hash?: string; user_agent?: string; geo_country?: string; geo_city?: string }) {
  const rooms = int(input.rooms, 1, 20, 1);
  const adults = int(input.adults, 1, 60, 1);
  const children = int(input.children, 0, 20, 0);
  const seniors = int(input.senior_citizens, 0, 20, 0);
  const nights = nightsBetween(input.checkin, input.checkout);
  const score = scoreInquiry({ ...input, rooms, adults, children, senior_citizens: seniors });
  const t = input.tracking || {};

  return {
    full_name: str(input.full_name, 120),
    mobile: str(input.mobile, 20),
    whatsapp: str(input.whatsapp, 20),
    email: str(input.email, 160),
    city: str(input.city, 80),
    state: str(input.state, 80),
    country: str(input.country, 80),
    pin_code: str(input.pin_code, 12),

    checkin: input.checkin,
    checkout: input.checkout,
    nights,
    flexible_dates: Boolean(input.flexible_dates),
    arrival_time: str(input.arrival_time, 40),
    preferred_checkin_time: str(input.preferred_checkin_time, 40),
    preferred_checkout_time: str(input.preferred_checkout_time, 40),

    rooms,
    adults,
    children,
    child_ages: str(input.child_ages, 120),
    senior_citizens: seniors,
    total_guests: totalGuests(adults, children, seniors),

    booking_category: str(input.booking_category, 60),
    room_preference: arr(input.room_preference),
    meal_plan: str(input.meal_plan, 40),
    transportation: arr(input.transportation),
    special_occasion: str(input.special_occasion, 60),

    gst_required: Boolean(input.gst_required),
    company_name: str(input.company_name, 160),
    gst_number: str(input.gst_number, 32),

    parking: arr(input.parking),
    accessibility: arr(input.accessibility),
    extra_requirements: arr(input.extra_requirements),
    budget_range: str(input.budget_range, 40),

    preferred_contact_method: str(input.preferred_contact_method, 20),
    preferred_contact_time: str(input.preferred_contact_time, 20),
    how_found_us: str(input.how_found_us, 40),
    message: str(input.message, 4000),
    consent: Boolean(input.consent),

    lead_score: score.lead_score,
    lead_tier: score.lead_tier,
    inquiry_priority: score.inquiry_priority,
    estimated_revenue: score.estimated_revenue,

    landing_page: str(t.landing_page, 500),
    current_url: str(t.current_url, 500),
    referrer: str(t.referrer, 500),
    utm_source: str(t.utm_source, 120),
    utm_medium: str(t.utm_medium, 120),
    utm_campaign: str(t.utm_campaign, 160),
    utm_term: str(t.utm_term, 160),
    utm_content: str(t.utm_content, 160),
    gclid: str(t.gclid, 200),
    fbclid: str(t.fbclid, 200),
    device_type: str(t.device_type, 20),
    browser: str(t.browser, 40),
    os: str(t.os, 40),
    language: str(t.language, 20),
    session_id: str(t.session_id, 80),

    geo_country: str(meta.geo_country, 80),
    geo_city: str(meta.geo_city, 80),
    ip_hash: str(meta.ip_hash, 80),
    user_agent: str(meta.user_agent, 400),
  };
}

export type SaveResult =
  | { ok: true; leadId: string; row: Record<string, unknown> }
  | { ok: false; error: string };

/**
 * Insert the inquiry and return the DB-assigned lead_id.
 * Never throws — the caller must always be able to answer the guest.
 */
export async function saveInquiry(row: ReturnType<typeof buildRow>): Promise<SaveResult> {
  const creds = credentials();
  if (!creds) return { ok: false, error: "supabase_not_configured" };

  try {
    const res = await fetch(`${creds.url}/rest/v1/${TABLE}`, {
      method: "POST",
      headers: {
        apikey: creds.key,
        Authorization: `Bearer ${creds.key}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(row),
      cache: "no-store",
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return { ok: false, error: `supabase_${res.status}: ${detail.slice(0, 300)}` };
    }

    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const saved = rows?.[0];
    const leadId = typeof saved?.lead_id === "string" ? saved.lead_id : "";
    if (!leadId) return { ok: false, error: "supabase_no_lead_id" };
    return { ok: true, leadId, row: saved };
  } catch (e) {
    return { ok: false, error: `supabase_exception: ${String(e).slice(0, 200)}` };
  }
}

/** Shape used by the email templates + GA4 payload. */
export function toInquiry(input: InquiryInput, row: ReturnType<typeof buildRow>, leadId: string): BookingInquiry {
  return {
    ...input,
    lead_id: leadId,
    status: "New Inquiry",
    nights: row.nights,
    total_guests: row.total_guests,
    lead_score: row.lead_score,
    lead_tier: row.lead_tier,
    inquiry_priority: row.inquiry_priority,
    estimated_revenue: row.estimated_revenue,
    created_at: new Date().toISOString(),
  };
}
