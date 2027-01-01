import { NextResponse } from "next/server";

/**
 * Temporary, read-only check of the Stayflexi Booking Engine key.
 * Answers on Vercel preview builds only (404 in production), takes no input,
 * makes GET calls that only read rooms and rates, and never returns the key.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const HOTEL_ID = "29355";
const BE = "https://api.stayflexi.com/core/api/v1/beservice/hoteldetailadvanced";
const CM = "https://api.stayflexi.com/core/apiv1/cmservice/gethoteldetail/";

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const arr = (v: unknown): Json[] => (Array.isArray(v) ? v.map(obj) : []);

async function read(url: string, params: Record<string, string>, key: string) {
  try {
    const res = await fetch(`${url}?${new URLSearchParams(params)}`, {
      headers: { "X-SF-API-KEY": key },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    let body: Json = {};
    let isJson = true;
    try {
      body = obj(JSON.parse(text));
    } catch {
      isJson = false;
    }
    return { http: res.status, bytes: text.length, isJson, body };
  } catch (e) {
    return { http: 0, bytes: 0, isJson: false, body: {} as Json, error: e instanceof Error ? e.name : "error" };
  }
}
type Result = Awaited<ReturnType<typeof read>>;

const head = ({ body, ...r }: Result) => ({
  ...r,
  topKeys: Object.keys(body).slice(0, 30),
  status: body.status,
  message: typeof body.message === "string" ? body.message.slice(0, 200) : undefined,
});

const rooms = (r: Result) =>
  Object.values(obj(r.body.roomTypeMap)).map(obj).map((t) => ({
    id: t.roomTypeId,
    name: t.roomTypeName,
    maxOccupancy: t.maxOccupancy,
    fees: t.bookingFeeDetails,
    combos: arr(t.combos).map((c) => ({
      availableRooms: c.availableRooms,
      rates: arr(c.rates).map((p) => ({
        id: p.ratePlanId,
        name: p.ratePlanName,
        price: p.priceMap,
        promoPrice: p.promoPriceMap,
        taxes: p.taxes,
      })),
    })),
  }));

export async function GET() {
  if (process.env.VERCEL_ENV !== "preview") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const key = process.env.STAYFLEXI_BOOKING_API_KEY?.trim();
  const pmsId = process.env.STAYFLEXI_PMS_ID?.trim();
  const present = { STAYFLEXI_BOOKING_API_KEY: !!key, STAYFLEXI_PMS_ID: !!pmsId };
  if (!key) {
    // Names only, to spot a setting saved under a different name.
    const similarNames = Object.keys(process.env).filter((n) => /stayflexi|sf_|pms|hotel_website/i.test(n));
    return NextResponse.json({ present, project: process.env.VERCEL_PROJECT_PRODUCTION_URL, similarNames });
  }

  const stay = {
    hotelId: HOTEL_ID,
    checkin: "20-01-2027 11:00:00",
    checkout: "21-01-2027 11:00:00",
    discount: "0",
  };
  const [live, control, promo, detail] = await Promise.all([
    read(BE, stay, key),
    // Same call with a wrong key: shows whether the real key is what opens it.
    read(BE, stay, "invalid-key-control"),
    read(BE, { ...stay, promoCode: "VINAYAK10" }, key),
    pmsId ? read(CM, { pmsId, hotelId: HOTEL_ID }, key) : null,
  ]);

  return NextResponse.json({
    present,
    stay,
    bookingEngine: { ...head(live), currency: live.body.currency, rooms: rooms(live) },
    wrongKeyControl: { ...head(control), roomTypes: rooms(control).length },
    promo: { ...head(promo), rooms: rooms(promo) },
    pmsLink: detail && {
      ...head(detail),
      roomTypes: arr(detail.body.roomTypeList).map((t) => ({ id: t.roomTypeId, name: t.roomTypeName, rooms: t.roomCountPerRoomType })),
      ratePlans: arr(detail.body.ratePlanList).map((p) => ({ id: p.ratePlanId, name: p.ratePlanName })),
    },
  });
}
