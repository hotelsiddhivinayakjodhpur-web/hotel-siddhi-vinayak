import "server-only";
import { STAYFLEXI_HOTEL_ID, DIRECT_OFFER } from "@/lib/config";
import { rooms as siteRooms } from "@/lib/data";
import { CHECK_IN_TIME, CHECK_OUT_TIME, bookingMode, keys } from "./settings";
import { ddmmyyyy, nightsOf, toPaise } from "./rules";

const BE = "https://api.stayflexi.com/core/api/v1/beservice";
const CM = "https://api.stayflexi.com/core/apiv1/cmservice";
const PAYMENTS = "https://api.stayflexi.com/api/v2/payments/recordExternalPayment/";

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.map(obj) : []);
/** Stayflexi can refuse with HTTP 200 and the real answer, such as "401", in `code`. */
const refused = (http: number, body: Json) =>
  http !== 200 || body.status === false || !!body.error || Number(body.code) >= 400;
const num = (v: unknown) => (v === null || v === "" || v === undefined ? NaN : Number(v));

/** Fetch errors can quote a bad header value, which would be the key. Log the type only. */
export const safeError = (e: unknown) => {
  const x = e as { name?: string; message?: string; cause?: { code?: string } };
  return [x?.name ?? "Error", x?.cause?.code, /header/i.test(x?.message ?? "") ? "the key has characters that are not allowed" : ""].filter(Boolean).join(" ");
};

async function call(url: string, init: RequestInit = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { "X-SF-API-KEY": keys.stayflexi(), ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers as Record<string, string>) },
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
  return { http: res.status, body, text };
}

export type Stay = { checkin: string; checkout: string; rooms: number; adults: number };

/** One room type with one meal plan, priced for all rooms and nights. Money in paise. */
export type Offer = {
  roomTypeId: string; roomName: string; ratePlanId: string; planName: string;
  available: number; original: number; price: number; tax: number; total: number; promo: string;
  /** Stayflexi's own name and time slot, which the booking must repeat. */
  slot: { name: string; checkIn: string; checkOut: string; checkInPretty: string; checkOutPretty: string };
};

/** A room the guest can see but not choose, and why. */
export type Blocked = { roomTypeId: string; roomName: string; available: number; reason: "sold_out" | "too_few" | "too_small"; sleeps: number };
export type Search = { offers: Offer[]; blocked: Blocked[]; sample: boolean };

/** The hotel may add words after the plan, as in "CP  ( FIX BREAKFAST )". Only the first word counts. */
const planOf = (name: unknown) => /^\s*(EP|CP|MAP|AP)\b/i.exec(String(name ?? ""))?.[1].toUpperCase();
const KINDS = ["family", "triple", "super", "deluxe"];
const kindOf = (name: string) => KINDS.find((k) => name.toLowerCase().includes(k));
const siteName = (name: string) => siteRooms.find((r) => kindOf(r.name) === kindOf(name))?.name ?? name.trim();

/**
 * Read a search reply. Prices cover the whole stay and one room, and the tax is
 * already worked out on the discounted price (checked on real replies, 1 Jan 2027).
 */
export function parseSearch(body: Json, stay: Stay, promo: string): Omit<Search, "sample"> {
  const offers: Offer[] = [];
  const blocked: Blocked[] = [];
  for (const t of Object.values(obj(body.roomTypeMap)).map(obj)) {
    // Only the room types the website describes, and none the hotel has hidden.
    if (t.hidden === "yes" || !kindOf(String(t.roomTypeName))) continue;
    // Extra hotel fees are not priced here. Hide the room rather than undercharge.
    if (num(t.bookingFee) > 0 || list(t.bookingFeeDetails).some((f) => num(f.fee_value) !== 0)) continue;
    const id = String(t.roomTypeId);
    const roomName = siteName(String(t.roomTypeName));
    const sleeps = num(t.maxOccupancy);
    // The same room is also listed with a dearer early slot. Take the shortest, normal one.
    const combo = list(t.combos).sort((a, b) => num(a.hoursDifference) - num(b.hoursDifference))[0];
    const count = num(combo?.availableRooms);
    const available = count > 0 ? count : 0;
    const block = (reason: Blocked["reason"]) => blocked.push({ roomTypeId: id, roomName, available, reason, sleeps });
    if (!available) { block("sold_out"); continue; }
    if (sleeps < stay.adults) { block("too_small"); continue; }
    if (available < stay.rooms) { block("too_few"); continue; }
    const before = offers.length;
    for (const r of list(combo.rates)) {
      const planName = planOf(r.ratePlanName);
      // Other plans carry their own cancellation terms, which differ from the website's.
      if (!planName || r.otaOnly === "ON") continue;
      const k = String(stay.adults);
      const normal = num(obj(r.priceMap)[k]);
      const discounted = num(obj(r.promoPriceMap)[k]);
      const usePromo = !!promo && discounted > 0 && discounted < normal;
      const price = usePromo ? discounted : normal;
      const tax = num(obj(r.taxes)[k]);
      // A missing or odd number means we misread the reply. Never guess a price.
      if (!(price > 0) || !(tax >= 0) || tax > price * 0.3) continue;
      const many = (v: number) => toPaise(v) * stay.rooms;
      offers.push({
        roomTypeId: id, roomName, ratePlanId: String(r.ratePlanId), planName,
        available, original: many(normal), price: many(price), tax: many(tax),
        total: many(price) + many(tax), promo: usePromo ? promo : "",
        slot: {
          name: String(t.roomTypeName), checkIn: String(combo.checkIn), checkOut: String(combo.checkOut),
          checkInPretty: String(combo.checkInPretty), checkOutPretty: String(combo.checkOutPretty),
        },
      });
    }
    if (offers.length === before) {
      // Rooms exist but no plan can be sold. Log it, because a renamed plan would look the same.
      console.error(JSON.stringify({ scope: "booking", event: "no_sellable_plan", room: roomName }));
      block("sold_out");
    }
  }
  // Stayflexi leaves a room type out of its reply once it is sold out or closed for the dates.
  const seen = new Set([...offers, ...blocked].map((r) => r.roomName));
  for (const r of siteRooms) {
    if (!seen.has(r.name)) blocked.push({ roomTypeId: r.slug, roomName: r.name, available: 0, reason: "sold_out", sleeps: 0 });
  }
  return { offers: offers.sort((a, b) => a.total - b.total), blocked };
}

/** Made-up round numbers, shown only in demo and always labelled as samples. */
function sampleOffers(stay: Stay): Search {
  const n = nightsOf(stay.checkin, stay.checkout) * stay.rooms;
  const types: [string, string, number, number][] = [
    ["S1", "Deluxe Room", 1000, 2], ["S2", "Super Deluxe Room", 2000, 2],
    ["S3", "Triple Deluxe Room", 3000, 3], ["S4", "Family Four Bed Room", 4000, 4],
  ];
  const offers = types.filter(([, , , max]) => stay.adults <= max).flatMap(([id, name, base]) =>
    [["EP", 0], ["CP", 200]].map(([plan, extra]) => {
      const original = toPaise((base + Number(extra)) * n);
      const price = Math.round(original * (1 - DIRECT_OFFER.percent / 100));
      const tax = Math.round(price * 0.05);
      return { roomTypeId: id, roomName: name, ratePlanId: String(plan), planName: String(plan), available: 3, original, price, tax, total: price + tax, promo: DIRECT_OFFER.code,
        slot: { name, checkIn: "", checkOut: "", checkInPretty: "", checkOutPretty: "" } };
    }),
  );
  return { offers, blocked: [], sample: true };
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
export async function searchOffers(stay: Stay): Promise<Search> {
  const demo = bookingMode() === "demo";
  if (!keys.stayflexi()) {
    if (!demo) throw new Error("no Stayflexi key");
    return sampleOffers(stay);
  }
  try {
    return await realOffers(stay);
  } catch (e) {
    if (!demo) throw e;
    console.error(JSON.stringify({ scope: "booking", event: "demo_sample_prices", error: safeError(e) }));
    return sampleOffers(stay);
  }
}

async function realOffers(stay: Stay): Promise<Search> {
  // An invalid code returns an empty reply, so ask without it at the same time.
  const [promo, plain] = await Promise.all([searchRaw(stay, DIRECT_OFFER.code).catch(() => null), searchRaw(stay)]);
  if (promo?.http === 200 && Object.keys(obj(promo.body.roomTypeMap)).length) {
    return { ...parseSearch(promo.body, stay, DIRECT_OFFER.code), sample: false };
  }
  if (plain.http !== 200 || !("roomTypeMap" in plain.body)) throw new Error(`Stayflexi search failed (${plain.http})`);
  return { ...parseSearch(plain.body, stay, ""), sample: false };
}

export type Guest = { firstName: string; lastName: string; email: string; phone: string; requests: string };

/** Hold the rooms. Stayflexi confirms the booking when the payment is recorded. */
export async function holdRooms(stay: Stay, offer: Offer, guest: Guest): Promise<string> {
  const amount = offer.total / 100;
  const { http, body } = await call(`${BE}/perform-booking`, {
    method: "POST",
    body: JSON.stringify({
      // The amount is already discounted. Sending the code as well makes Stayflexi take the discount
      // off a second time (seen on a real booking, 2 Jan 2027), so the code goes in the notes.
      appliedPromocode: "",
      bookingFees: 0,
      bookingSource: "STAYFLEXI_OD",
      bookingStatus: "CONFIRMED",
      checkin: offer.slot.checkIn,
      checkout: offer.slot.checkOut,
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
      promoAmount: 0,
      promoInfo: {},
      refundableBookingFee: 0,
      requestToBook: false,
      roomStays: Array.from({ length: stay.rooms }, () => ({
        bookingFee: 0, bookingFeeArray: [], bookingFeeName: "",
        comboCheckIn: offer.slot.checkInPretty, comboCheckOut: offer.slot.checkOutPretty,
        numAdults: stay.adults, numChildren: 0, numChildren1: 0,
        promotionThere: false,
        ratePlanId: offer.ratePlanId, roomTaxesMap: {},
        roomTypeId: offer.roomTypeId, roomTypeName: offer.slot.name,
      })),
      specialRequests: [guest.requests, offer.promo && `Website price, ${offer.promo} already applied.`].filter(Boolean).join(" "),
    }),
  });
  const id = body.bookingId ?? body.booking_id ?? obj(body.data).bookingId;
  if (refused(http, body) || typeof id !== "string" || !id) {
    // Field names and Stayflexi's own message only, no guest details.
    throw new Error(`Stayflexi hold failed (${http}) ${String(body.message ?? "").slice(0, 120)} [${Object.keys(body).join(",")}]`);
  }
  return id;
}

export type Recorded = "recorded" | "duplicate" | "gone" | "cancelled" | "unknown";

/** Put the payment on the folio, which also confirms the held booking. Safe to repeat. */
export async function recordPayment(p: { bookingId: string; paymentId: string; amount: number; method: string }): Promise<Recorded> {
  try {
    const { http, body, text } = await call(PAYMENTS, {
      method: "POST",
      body: JSON.stringify({
        amount: p.amount / 100, booking_id: p.bookingId, booking_source: "CUSTOM_BE", currency: "INR",
        gateway_message: "", hotel_id: Number(STAYFLEXI_HOTEL_ID), module_source: "CUSTOM_BE_PAYMENT", notes: "",
        payment_gateway_id: p.paymentId, payment_issuer: "", payment_mode: p.method.toUpperCase(), payment_type: p.method,
        pg_name: "RAZORPAY", pms_id: keys.pmsId(), requires_post_payment_confirmation: "true", status: "SUCCESS",
      }),
    });
    const code = obj(body.error).code;
    if (!refused(http, body)) return body.duplicate === true ? "duplicate" : "recorded";
    // Only these two exact answers mean "no booking". A wrong URL can also be a 404.
    if (http === 404 && code === "BOOKING_NOT_FOUND") return "gone";
    if (http === 409 && code === "BOOKING_CANCELLED") return "cancelled";
    console.error(JSON.stringify({ scope: "booking", event: "record_unexpected", http, code, reply: text.slice(0, 400), bookingId: p.bookingId }));
  } catch (e) {
    console.error(JSON.stringify({ scope: "booking", event: "record_failed", error: safeError(e), bookingId: p.bookingId }));
  }
  return "unknown";
}

export type BookingState = "active" | "cancelled" | "missing" | "unknown";

export const bookingRaw = (bookingId: string) => call(`${BE}/bookinginfo?${new URLSearchParams({ bookingId })}`);

export async function bookingState(bookingId: string): Promise<BookingState> {
  try {
    const { http, body } = await call(`${BE}/bookinginfo?${new URLSearchParams({ bookingId })}`);
    if (http !== 200 || Number(body.code) >= 400) return "unknown";
    if (body.status === false) return "missing";
    const status = String(body.bookingStatus ?? obj(body.data).bookingStatus ?? "").toUpperCase();
    if (!status) return "unknown";
    return status.includes("CANCEL") ? "cancelled" : "active";
  } catch {
    return "unknown";
  }
}

/**
 * Really cancels the booking. Does not refund.
 * Uses the Channel Manager call: the Booking Engine one (/bookingcancellation) refuses a
 * Developers key with "Please specify the correct api key" (seen 2 Jan 2027).
 * True only once Stayflexi itself shows the booking as gone, because money is returned after this.
 */
export async function cancelBooking(bookingId: string): Promise<boolean> {
  const { http, body, text } = await call(
    `${CM}/cancel/?${new URLSearchParams({ pmsId: keys.pmsId(), hotelId: STAYFLEXI_HOTEL_ID })}`,
    { method: "POST", headers: { "Content-Type": "text/plain" }, body: bookingId },
  );
  if (refused(http, body)) {
    console.error(JSON.stringify({ scope: "booking", event: "cancel_refused", http, reply: text.slice(0, 400), bookingId }));
    return false;
  }
  for (let i = 0; i < 4; i++) {
    const state = await bookingState(bookingId);
    if (state === "cancelled" || state === "missing") return true;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
}

/** Read-only: does Stayflexi accept this key and PMS ID together, and is the hotel linked to them? */
export async function keyCheck() {
  const [all, one] = await Promise.all([
    call(`${CM}/hotels/?${new URLSearchParams({ pmsId: keys.pmsId() })}`),
    call(`${CM}/gethoteldetail/?${new URLSearchParams({ pmsId: keys.pmsId(), hotelId: STAYFLEXI_HOTEL_ID })}`),
  ]);
  const hotels = list(all.body.allHotels);
  return {
    pmsId: keys.pmsId(),
    accepted: !refused(all.http, all.body),
    hotelLinked: hotels.some((h) => String(h.hotelId) === STAYFLEXI_HOTEL_ID),
    hotelReadable: !refused(one.http, one.body) && list(one.body.roomTypeList).length > 0,
    replies: [all, one].map((r) => `${r.http} ${r.text.slice(0, 200)}`),
  };
}
