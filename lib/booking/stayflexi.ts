import "server-only";
import { STAYFLEXI_HOTEL_ID, DIRECT_OFFER } from "@/lib/config";
import { CHECK_IN_TIME, CHECK_OUT_TIME, PRICE_BASIS, bookingMode, keys } from "./settings";
import { ddmmyyyy, nightsOf, toPaise } from "./rules";

const BE = "https://api.stayflexi.com/core/api/v1/beservice";
const PAYMENTS = "https://api.stayflexi.com/api/v2/payments/recordExternalPayment/";

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.map(obj) : []);
const num = (v: unknown) => (v === null || v === "" || v === undefined ? NaN : Number(v));

/** Fetch errors can quote a bad header value, which would be the key. Log the type only. */
export const safeError = (e: unknown) => {
  const x = e as { name?: string; message?: string; cause?: { code?: string } };
  return [x?.name ?? "Error", x?.cause?.code, /header/i.test(x?.message ?? "") ? "the key has characters that are not allowed" : ""].filter(Boolean).join(" ");
};

async function call(url: string, init: RequestInit = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { "X-SF-API-KEY": keys.stayflexi(), ...(init.body ? { "Content-Type": "application/json" } : {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  let body: Json = {};
  try {
    body = obj(JSON.parse(text));
  } catch {
    /* an empty or non-JSON reply stays {} */
  }
  return { http: res.status, body };
}

export type Stay = { checkin: string; checkout: string; rooms: number; adults: number };

/** One room type with one meal plan, priced for all rooms and nights. Money in paise. */
export type Offer = {
  roomTypeId: string; roomName: string; ratePlanId: string; planName: string;
  available: number; original: number; price: number; tax: number; total: number; promo: string;
};

function parseOffers(body: Json, stay: Stay, promo: string): Offer[] {
  const factor = PRICE_BASIS === "night" ? nightsOf(stay.checkin, stay.checkout) : 1;
  const out: Offer[] = [];
  for (const t of Object.values(obj(body.roomTypeMap)).map(obj)) {
    // Extra hotel fees are not priced here yet. Hide the room rather than undercharge.
    if (list(t.bookingFeeDetails).some((f) => num(f.fee_value) !== 0)) continue;
    const combo = list(t.combos)[0];
    const available = num(combo?.availableRooms);
    if (!combo || !(available >= stay.rooms)) continue;
    for (const r of list(combo.rates)) {
      const k = String(stay.adults);
      const list_ = num(obj(r.priceMap)[k]);
      const discounted = num(obj(r.promoPriceMap)[k]);
      const usePromo = !!promo && discounted > 0 && discounted < list_;
      const price = usePromo ? discounted : list_;
      const tax = num(obj(r.taxes)[k]);
      // A missing or odd number means we misread the reply. Never guess a price.
      if (!(price > 0) || !(tax >= 0) || tax > price * 0.3) continue;
      const many = (v: number) => toPaise(v * factor) * stay.rooms;
      out.push({
        roomTypeId: String(t.roomTypeId), roomName: String(t.roomTypeName),
        ratePlanId: String(r.ratePlanId), planName: String(r.ratePlanName ?? ""),
        available, original: many(list_), price: many(price), tax: many(tax),
        total: many(price) + many(tax), promo: usePromo ? promo : "",
      });
    }
  }
  return out.sort((a, b) => a.total - b.total);
}

/** Made-up round numbers, shown only in demo and always labelled as samples. */
function sampleOffers(stay: Stay): Offer[] {
  const n = nightsOf(stay.checkin, stay.checkout) * stay.rooms;
  const types: [string, string, number, number][] = [
    ["S1", "Deluxe Room", 1000, 2], ["S2", "Super Deluxe Room", 2000, 2],
    ["S3", "Triple Deluxe Room", 3000, 3], ["S4", "Family Four Bed Room", 4000, 4],
  ];
  return types.filter(([, , , max]) => stay.adults <= max).flatMap(([id, name, base]) =>
    [["EP", 0], ["CP", 200]].map(([plan, extra]) => {
      const original = toPaise((base + Number(extra)) * n);
      const price = Math.round(original * (1 - DIRECT_OFFER.percent / 100));
      const tax = Math.round(price * 0.05);
      return { roomTypeId: id, roomName: name, ratePlanId: String(plan), planName: String(plan), available: 3, original, price, tax, total: price + tax, promo: DIRECT_OFFER.code };
    }),
  );
}

export async function searchRaw(stay: Pick<Stay, "checkin" | "checkout">, promo = "") {
  const q = new URLSearchParams({
    hotelId: STAYFLEXI_HOTEL_ID,
    checkin: `${ddmmyyyy(stay.checkin)} ${CHECK_IN_TIME}`,
    checkout: `${ddmmyyyy(stay.checkout)} ${CHECK_OUT_TIME}`,
    discount: "0",
    ...(promo ? { promoCode: promo } : {}),
  });
  return call(`${BE}/hoteldetailadvanced?${q}`);
}

/** Live offers, with the direct-booking code applied when Stayflexi accepts it. */
export async function searchOffers(stay: Stay): Promise<{ offers: Offer[]; sample: boolean }> {
  const demo = bookingMode() === "demo";
  if (!keys.stayflexi()) {
    if (!demo) throw new Error("no Stayflexi key");
    return { offers: sampleOffers(stay), sample: true };
  }
  try {
    return await realOffers(stay);
  } catch (e) {
    if (!demo) throw e;
    console.error(JSON.stringify({ scope: "booking", event: "demo_sample_prices", error: safeError(e) }));
    return { offers: sampleOffers(stay), sample: true };
  }
}

async function realOffers(stay: Stay): Promise<{ offers: Offer[]; sample: boolean }> {
  // An invalid code returns an empty reply, so ask without it at the same time.
  const [promo, plain] = await Promise.all([searchRaw(stay, DIRECT_OFFER.code).catch(() => null), searchRaw(stay)]);
  if (promo?.http === 200 && Object.keys(obj(promo.body.roomTypeMap)).length) {
    return { offers: parseOffers(promo.body, stay, DIRECT_OFFER.code), sample: false };
  }
  if (plain.http !== 200 || !("roomTypeMap" in plain.body)) throw new Error(`Stayflexi search failed (${plain.http})`);
  return { offers: parseOffers(plain.body, stay, ""), sample: false };
}

export type Guest = { firstName: string; lastName: string; email: string; phone: string; requests: string };

/** Hold the rooms. Stayflexi confirms the booking when the payment is recorded. */
export async function holdRooms(stay: Stay, offer: Offer, guest: Guest): Promise<string> {
  const amount = offer.total / 100;
  const clock = (iso: string) => {
    const [y, m, d] = iso.split("-");
    const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m) - 1];
    return `${d}-${month}-${y} 11 AM`;
  };
  const { http, body } = await call(`${BE}/perform-booking`, {
    method: "POST",
    body: JSON.stringify({
      appliedPromocode: offer.promo,
      bookingFees: 0,
      bookingSource: "STAYFLEXI_OD",
      bookingStatus: "CONFIRMED",
      checkin: `${ddmmyyyy(stay.checkin)} ${CHECK_IN_TIME}`,
      checkout: `${ddmmyyyy(stay.checkout)} ${CHECK_OUT_TIME}`,
      ctaId: "",
      customerDetails: {
        address: "", city: "", country: "", state: "", zipcode: "",
        emailId: guest.email, firstName: guest.firstName, lastName: guest.lastName, phoneNumber: guest.phone,
      },
      hotelId: STAYFLEXI_HOTEL_ID,
      isAddOnPresent: false,
      isEnquiry: true,
      isExternalPayment: false,
      isInsured: false,
      paymentDetails: { payAtHotel: false, roomRate: amount, sellRate: amount },
      posOrderList: [],
      promoAmount: offer.promo ? (offer.original - offer.price) / 100 : 0,
      promoInfo: {},
      refundableBookingFee: 0,
      requestToBook: false,
      roomStays: Array.from({ length: stay.rooms }, () => ({
        bookingFee: 0, bookingFeeArray: [], bookingFeeName: "",
        comboCheckIn: clock(stay.checkin), comboCheckOut: clock(stay.checkout),
        numAdults: stay.adults, numChildren: 0, numChildren1: 0,
        promotionThere: !!offer.promo,
        ratePlanId: offer.ratePlanId, roomTaxesMap: {},
        roomTypeId: offer.roomTypeId, roomTypeName: offer.roomName,
      })),
      specialRequests: guest.requests,
    }),
  });
  const id = body.bookingId ?? body.booking_id ?? obj(body.data).bookingId;
  if (http !== 200 || body.status === false || typeof id !== "string" || !id) throw new Error(`Stayflexi hold failed (${http})`);
  return id;
}

export type Recorded = "recorded" | "duplicate" | "gone" | "cancelled" | "unknown";

/** Put the payment on the folio, which also confirms the held booking. Safe to repeat. */
export async function recordPayment(p: { bookingId: string; paymentId: string; amount: number; method: string }): Promise<Recorded> {
  try {
    const { http, body } = await call(PAYMENTS, {
      method: "POST",
      body: JSON.stringify({
        amount: p.amount / 100, booking_id: p.bookingId, booking_source: "CUSTOM_BE", currency: "INR",
        gateway_message: "", hotel_id: Number(STAYFLEXI_HOTEL_ID), module_source: "CUSTOM_BE_PAYMENT", notes: "",
        payment_gateway_id: p.paymentId, payment_issuer: "", payment_mode: p.method.toUpperCase(), payment_type: p.method,
        pg_name: "RAZORPAY", pms_id: keys.pmsId(), requires_post_payment_confirmation: "true", status: "SUCCESS",
      }),
    });
    const code = obj(body.error).code;
    if (http === 200 && !body.error && body.status !== false) return body.duplicate === true ? "duplicate" : "recorded";
    // Only these two exact answers mean "no booking". A wrong URL can also be a 404.
    if (http === 404 && code === "BOOKING_NOT_FOUND") return "gone";
    if (http === 409 && code === "BOOKING_CANCELLED") return "cancelled";
    console.error(JSON.stringify({ scope: "booking", event: "record_unexpected", http, code, bookingId: p.bookingId }));
  } catch (e) {
    console.error(JSON.stringify({ scope: "booking", event: "record_failed", error: safeError(e), bookingId: p.bookingId }));
  }
  return "unknown";
}

export type BookingState = "active" | "cancelled" | "missing" | "unknown";

export async function bookingState(bookingId: string): Promise<BookingState> {
  try {
    const { http, body } = await call(`${BE}/bookinginfo?${new URLSearchParams({ bookingId })}`);
    if (http !== 200) return "unknown";
    if (body.status === false) return "missing";
    const status = String(body.bookingStatus ?? obj(body.data).bookingStatus ?? "").toUpperCase();
    if (!status) return "unknown";
    return status.includes("CANCEL") ? "cancelled" : "active";
  } catch {
    return "unknown";
  }
}

/** Really cancels the booking (Stayflexi uses GET for this). Does not refund. */
export async function cancelBooking(bookingId: string): Promise<boolean> {
  const { http, body } = await call(`${BE}/bookingcancellation?${new URLSearchParams({ bookingId })}`);
  return http === 200 && body.status !== false && !body.error;
}
