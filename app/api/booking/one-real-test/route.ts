import { json } from "@/lib/booking/http";
import { getOrder, getPayment, SRC } from "@/lib/booking/razorpay";
import { keys } from "@/lib/booking/settings";
import { bookingRaw, bookingState, cancelBooking, recordPayment, safeError, searchOffers } from "@/lib/booking/stayflexi";
import { open } from "@/lib/booking/token";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * TEMPORARY, remove after use. The one real Stayflexi booking the owner approved on
 * 2 Jan 2027: "MR TEXT", Triple Deluxe, CP, 8 to 9 Jan, 1 adult. It is already made; nothing can be booked here.
 *   ?step=record&pay=pay_x&t=token  record the same Test Mode payment again
 *   ?step=state&t=token   read the booking
 *   ?step=cancel&t=token  cancel that same booking
 */
const STAY = { checkin: "2027-01-08", checkout: "2027-01-09", rooms: 1, adults: 1 };

export async function GET(req: Request) {
  if (process.env.VERCEL_ENV !== "preview" || !keys.razorpayId().startsWith("rzp_test_")) return json({ error: "Not found" }, 404);
  const q = new URL(req.url).searchParams;
  const step = q.get("step");
  const triple = async () => (await searchOffers(STAY)).offers.find((o) => o.roomName === "Triple Deluxe Room" && o.planName === "CP");
  try {
    const bid = open<{ bid: string }>("b", q.get("t") ?? "")?.bid;
    if (!bid) return json({ error: "token" }, 400);
    if (step === "record") {
      // The same test payment, on the same test booking, sent once more to read why Stayflexi refused it.
      const payment = await getPayment(q.get("pay") ?? "");
      const order = await getOrder(payment.order_id);
      if (order?.notes?.src !== SRC || payment.status !== "captured") return json({ error: "payment", status: payment.status }, 409);
      const recorded = await recordPayment({ bookingId: bid, paymentId: payment.id, amount: payment.amount, method: payment.method });
      return json({ bid, recorded, after: await bookingRaw(bid).catch((e) => safeError(e)) });
    }
    if (step === "cancel") {
      const before = await bookingState(bid);
      const cancelled = before === "cancelled" || (await cancelBooking(bid));
      return json({ bid, before, cancelled, after: await bookingState(bid), left: (await triple())?.available });
    }
    return json({ bid, state: await bookingState(bid), raw: (await bookingRaw(bid)).body, left: (await triple())?.available });
  } catch (e) {
    return json({ error: e instanceof Error && /^(Stayflexi|Razorpay)/.test(e.message) ? e.message : safeError(e) }, 502);
  }
}
