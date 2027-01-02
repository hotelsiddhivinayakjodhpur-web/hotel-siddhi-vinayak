import { bookingMode } from "@/lib/booking/settings";
import { json, limited } from "@/lib/booking/http";
import { getOrder, getPayment, refund } from "@/lib/booking/razorpay";
import { isOurs } from "@/lib/booking/settle";
import { bookingState, cancelBooking } from "@/lib/booking/stayflexi";
import { alertHotel } from "@/lib/booking/notify";
import { inr } from "@/lib/booking/rules";
import { open } from "@/lib/booking/token";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** The hotel approved: cancel in Stayflexi if it is not cancelled yet, then refund. */
export async function POST(req: Request) {
  const mode = bookingMode();
  if (mode === "off") return json({ error: "off" }, 404);
  if (limited(req, "refund", 20)) return json({ error: "limited" }, 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const link = open<{ o: string; p: string; due: number }>("r", b.token);
  if (!link || (b.choice !== "policy" && b.choice !== "full")) return json({ error: "This link is not valid." }, 400);
  try {
    const order = await getOrder(link.o);
    if (!isOurs(order)) return json({ error: "This link is not valid." }, 400);
    const amount = b.choice === "full" ? order.amount : link.due;
    if (order.id.startsWith("demo_")) return json({ ok: true, refunded: amount });

    const payment = await getPayment(link.p);
    if (payment.order_id !== order.id || payment.status !== "captured") return json({ error: "This payment cannot be refunded. Please check it in Razorpay." }, 409);
    if (payment.amount_refunded > 0) return json({ error: `${inr(payment.amount_refunded)} was already refunded.` }, 409);

    if (mode !== "demo") {
      const state = await bookingState(order.notes.bid!);
      if (state === "unknown") return json({ error: "Stayflexi did not answer. Nothing was changed. Please try again." }, 502);
      if (state === "active" && !(await cancelBooking(order.notes.bid!))) return json({ error: "Stayflexi did not cancel the booking. No money was refunded." }, 502);
    }
    if (amount > 0) await refund(payment.id, amount, "cancel");
    await alertHotel(`Cancelled: ${order.notes.bid}`, amount > 0 ? `The booking is cancelled and a refund of ${inr(amount)} has started.` : "The booking is cancelled. No refund was due.", order);
    return json({ ok: true, refunded: amount });
  } catch (e) {
    console.error(JSON.stringify({ scope: "booking", event: "refund_failed", orderId: link.o, error: String(e) }));
    return json({ error: "The refund did not go through. Please check this booking in Stayflexi and Razorpay before trying again." }, 502);
  }
}
