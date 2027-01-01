import { bookingMode, keys, problems, razorpayActive } from "@/lib/booking/settings";
import { json } from "@/lib/booking/http";
import { safeError, searchRaw } from "@/lib/booking/stayflexi";
import { addDays, todayIST } from "@/lib/booking/rules";
import { DIRECT_OFFER } from "@/lib/config";

type Raw = {
  roomTypeName: string; hidden: string;
  combos?: { checkIn: string; availableRooms: number; rates?: { ratePlanName: string; priceMap?: Record<string, number>; promoPriceMap?: Record<string, number>; taxes?: Record<string, number> }[] }[];
};

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Setup check for previews (404 in production). Says which settings are present,
 * never their values, and runs read-only searches: one night, two nights and with
 * the promo code. Add ?checkin=YYYY-MM-DD for another date.
 */
export async function GET(req: Request) {
  if (process.env.VERCEL_ENV === "production") return json({ error: "Not found" }, 404);
  const names = [
    "STAYFLEXI_BOOKING_API_KEY", "STAYFLEXI_PMS_ID", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET",
    "BOOKING_SIGNING_SECRET", "RESEND_API_KEY", "RESEND_FROM", "CRON_SECRET",
  ];
  const present = Object.fromEntries(names.map((n) => [n, !!process.env[n]?.trim()]));
  // Shape only: shows a bad paste without showing the key.
  const shape = (v: string) => ({ length: v.length, hasSpaceOrLineBreak: /\s/.test(v), hasOddCharacters: /[^\x21-\x7e]/.test(v), hasEqualsOrQuotes: /[="'`]/.test(v) });
  const keyShape = { STAYFLEXI_BOOKING_API_KEY: shape(keys.stayflexi()), STAYFLEXI_PMS_ID: shape(keys.pmsId()) };
  const info = {
    keyShape, mode: bookingMode(), razorpayTestCheckout: razorpayActive(), present, missingForTest: problems("test"), missingForLive: problems("live") };
  if (!keys.stayflexi()) return json({ ...info, rates: "no Stayflexi key" });
  const asked = new URL(req.url).searchParams.get("checkin") ?? "";
  const checkin = /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : addDays(todayIST(), 20);
  const look = async (nights: number, promo = "") => {
    const r = await searchRaw({ checkin, checkout: addDays(checkin, nights) }, promo).catch((e) => ({ http: 0, body: { message: safeError(e) } as Record<string, unknown> }));
    // Enough to compare with Stayflexi by eye: rooms left, and the price and tax for two adults.
    const rooms = Object.values((r.body.roomTypeMap ?? {}) as Record<string, Raw>).map((t) => ({
      name: t.roomTypeName.trim(), hidden: t.hidden,
      slots: (t.combos ?? []).map((c) => ({ checkIn: c.checkIn, left: c.availableRooms, rates: (c.rates ?? []).map((x) => [x.ratePlanName, x.priceMap?.["2"], x.promoPriceMap?.["2"], x.taxes?.["2"]].join(" | ")) })),
    }));
    return { http: r.http, message: r.body.message, rooms };
  };
  const [oneNight, twoNights, withCode] = await Promise.all([look(1), look(2), look(1, DIRECT_OFFER.code)]);
  return json({ ...info, checkin, oneNight, twoNights, withCode });
}
