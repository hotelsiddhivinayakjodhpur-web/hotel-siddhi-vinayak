import { bookingMode, keys, problems, razorpayActive } from "@/lib/booking/settings";
import { json } from "@/lib/booking/http";
import { safeError, searchRaw } from "@/lib/booking/stayflexi";
import { addDays, todayIST } from "@/lib/booking/rules";
import { DIRECT_OFFER } from "@/lib/config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Setup check for previews (404 in production). Says which settings are present,
 * never their values, and runs read-only searches: one night, two nights and with
 * the promo code. Comparing one and two nights settles PRICE_BASIS.
 */
export async function GET() {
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
  const checkin = addDays(todayIST(), 20);
  const look = async (nights: number, promo = "") => {
    const r = await searchRaw({ checkin, checkout: addDays(checkin, nights) }, promo).catch((e) => ({ http: 0, body: { message: safeError(e) } as Record<string, unknown> }));
    return { http: r.http, topKeys: Object.keys(r.body), message: r.body.message, rooms: r.body.roomTypeMap };
  };
  const [oneNight, twoNights, withCode] = await Promise.all([look(1), look(2), look(1, DIRECT_OFFER.code)]);
  return json({ ...info, checkin, oneNight, twoNights, withCode });
}
