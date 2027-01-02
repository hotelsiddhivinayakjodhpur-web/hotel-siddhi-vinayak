import { createHmac } from "node:crypto";
import { json } from "@/lib/booking/http";
import { getOrder, getPayment, SRC } from "@/lib/booking/razorpay";
import { keys } from "@/lib/booking/settings";
import { bookingRaw, bookingState, cancelBooking, holdRooms, recordPayment, safeError, searchOffers } from "@/lib/booking/stayflexi";
import { safeEqual } from "@/lib/booking/token";
import { site } from "@/lib/config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * TEMPORARY, remove after use. The second real Stayflexi booking the owner approved on
 * 2 Jan 2027, 2:22 PM IST: "MR TEXT", Triple Deluxe, CP, 8 to 9 Jan, 1 adult. Nothing else can be booked here.
 *   ?step=book&pay=pay_x  hold the room and record an already paid Test Mode payment
 *   ?step=state&bid=..&t=..   read the booking
 *   ?step=cancel&bid=..&t=..  cancel that same booking
 */
const STAY = { checkin: "2027-01-08", checkout: "2027-01-09", rooms: 1, adults: 1 };
/** Keyed with the real API key, so no one can make a token for another booking. */
const seal = (bid: string) => createHmac("sha256", keys.stayflexi()).update(`one-real-test.${bid}`).digest("hex");
/** What this test should cost, in paise, and rooms free before the test. After the booking this no longer matches, so a repeated call cannot book twice. */
const TOTAL = 466734;
const FREE_BEFORE = 4;

export async function GET(req: Request) {
  if (process.env.VERCEL_ENV !== "preview" || !keys.razorpayId().startsWith("rzp_test_")) return json({ error: "Not found" }, 404);
  const q = new URL(req.url).searchParams;
  const step = q.get("step");
  const triple = async () => (await searchOffers(STAY)).offers.find((o) => o.roomName === "Triple Deluxe Room" && o.planName === "CP");
  try {
    if (step === "book") {
      const payment = await getPayment(q.get("pay") ?? "");
      const order = await getOrder(payment.order_id);
      if (order?.notes?.src !== SRC || payment.status !== "captured") return json({ error: "payment", status: payment.status }, 409);
      const offer = await triple();
      if (!offer || offer.available !== FREE_BEFORE || offer.total !== TOTAL) return json({ error: "rooms changed, nothing booked", left: offer?.available ?? 0, total: offer?.total }, 409);
      const bid = await holdRooms(STAY, offer, { firstName: "MR", lastName: "TEXT", email: site.email, phone: `+${site.phoneRaw}`, requests: "WEBSITE TEST BOOKING. Room 206 if free. Will be cancelled." });
      const held = await bookingRaw(bid).catch((e) => safeError(e));
      const leftWhileHeld = (await triple())?.available;
      const recorded = await recordPayment({ bookingId: bid, paymentId: payment.id, amount: payment.amount, method: payment.method });
      return json({ bid, t: seal(bid), total: offer.total, paid: payment.amount, held, leftWhileHeld, recorded, after: await bookingRaw(bid).catch((e) => safeError(e)) });
    }
    const bid = q.get("bid") ?? "";
    if (!bid || !safeEqual(q.get("t") ?? "", seal(bid))) return json({ error: "token" }, 400);
    if (step === "cancel") {
      const before = await bookingState(bid);
      const cancelled = before === "cancelled" || (await cancelBooking(bid));
      return json({ bid, before, cancelled, after: await bookingState(bid), left: (await triple())?.available });
    }
    return json({ bid, state: await bookingState(bid), raw: await bookingRaw(bid), left: (await triple())?.available });
  } catch (e) {
    return json({ error: e instanceof Error && /^(Stayflexi|Razorpay)/.test(e.message) ? e.message : safeError(e) }, 502);
  }
}
