/**
 * Booking Inquiry — outbound integration hooks (server-only).
 *
 * Deliberately generic and INERT until configured, so the inquiry system can be
 * wired to WhatsApp AI, Reception AI, a CRM or the CEO Dashboard later WITHOUT
 * touching the capture path or the Hotel AI OS repository.
 *
 * Nothing here imports the existing lib/aisensy lead flow: that pipeline serves
 * the older contact/booking forms and is left completely untouched. This module
 * is additive — if no env vars are set, every hook no-ops and reports `false`.
 *
 * Contract for downstream consumers (AI OS, CRM, dashboards):
 *   POST <WEBHOOK_URL>
 *   Content-Type: application/json
 *   X-HSV-Event: inquiry.created
 *   body: { event, lead_id, status, tier, priority, score, estimated_revenue,
 *           guest{...}, stay{...}, requirements{...}, source{...}, created_at }
 * The same JSON shape is also queryable directly from Supabase
 * `public.booking_inquiries` using the service-role key.
 */
import "server-only";
import type { BookingInquiry } from "./types";

export type IntegrationResult = {
  whatsapp: boolean;
  receptionAI: boolean;
  errors?: string[];
};

/** Stable, versioned payload — the integration contract for all consumers. */
export function toIntegrationPayload(q: BookingInquiry) {
  return {
    event: "inquiry.created",
    version: 1,
    lead_id: q.lead_id,
    status: q.status,
    tier: q.lead_tier,
    priority: q.inquiry_priority,
    score: q.lead_score,
    estimated_revenue: q.estimated_revenue,
    guest: {
      full_name: q.full_name,
      mobile: q.mobile,
      whatsapp: q.whatsapp || q.mobile,
      email: q.email || null,
      city: q.city || null,
      country: q.country || null,
    },
    stay: {
      checkin: q.checkin,
      checkout: q.checkout,
      nights: q.nights,
      rooms: q.rooms,
      adults: q.adults,
      children: q.children ?? 0,
      total_guests: q.total_guests,
      booking_category: q.booking_category || null,
      meal_plan: q.meal_plan || null,
      room_preference: q.room_preference || [],
    },
    requirements: {
      transportation: q.transportation || [],
      extra_requirements: q.extra_requirements || [],
      accessibility: q.accessibility || [],
      parking: q.parking || [],
      special_occasion: q.special_occasion || null,
      budget_range: q.budget_range || null,
      gst_required: Boolean(q.gst_required),
      message: q.message || null,
    },
    source: {
      how_found_us: q.how_found_us || null,
      utm_source: q.tracking?.utm_source || null,
      utm_medium: q.tracking?.utm_medium || null,
      utm_campaign: q.tracking?.utm_campaign || null,
      gclid: q.tracking?.gclid || null,
      fbclid: q.tracking?.fbclid || null,
      landing_page: q.tracking?.landing_page || null,
      device_type: q.tracking?.device_type || null,
    },
    created_at: q.created_at,
  };
}

/** Short human summary reused by WhatsApp templates and dashboards. */
export function summarise(q: BookingInquiry): string {
  const parts = [
    `${q.lead_tier} lead ${q.lead_id}`,
    `${q.full_name} (+${q.mobile})`,
    `${q.rooms} room(s), ${q.total_guests} guest(s), ${q.nights} night(s)`,
    `${q.checkin} → ${q.checkout}`,
  ];
  if (q.booking_category) parts.push(q.booking_category);
  return parts.join(" · ");
}

async function postWebhook(url: string, payload: unknown, event: string, secret?: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-HSV-Event": event,
        ...(secret ? { "X-HSV-Secret": secret } : {}),
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * WhatsApp alert to the reservation desk via AiSensy.
 * Self-contained: uses its own template env var so the existing AiSensy
 * campaigns used by the older forms are not affected in any way.
 */
async function notifyWhatsApp(q: BookingInquiry): Promise<boolean> {
  const apiKey = process.env.AISENSY_API_KEY;
  const apiUrl = process.env.AISENSY_API_URL;
  const admin = process.env.ADMIN_WHATSAPP_NUMBER;
  const campaign = process.env.AISENSY_TPL_INQUIRY_ALERT; // dedicated template
  if (!apiKey || !apiUrl || !admin || !campaign) return false;

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey,
        campaignName: campaign,
        destination: admin,
        userName: "Hotel Siddhi Vinayak",
        source: "website-inquiry",
        templateParams: [
          q.lead_id,
          q.full_name,
          String(q.rooms),
          String(q.total_guests),
          `${q.checkin} to ${q.checkout}`,
          q.lead_tier,
        ],
      }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Fan out to configured consumers. Never throws; the caller must always be able
 * to confirm the inquiry to the guest.
 */
export async function dispatchIntegrations(q: BookingInquiry): Promise<IntegrationResult> {
  const payload = toIntegrationPayload(q);
  const errors: string[] = [];

  const receptionUrl = process.env.RECEPTION_AI_WEBHOOK_URL;
  const secret = process.env.INTEGRATION_WEBHOOK_SECRET;

  const [whatsapp, receptionAI] = await Promise.all([
    notifyWhatsApp(q).catch((e) => { errors.push(`whatsapp:${e}`); return false; }),
    receptionUrl
      ? postWebhook(receptionUrl, payload, "inquiry.created", secret).catch((e) => { errors.push(`reception:${e}`); return false; })
      : Promise.resolve(false),
  ]);

  return { whatsapp, receptionAI, ...(errors.length ? { errors } : {}) };
}
