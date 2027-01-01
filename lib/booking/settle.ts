import "server-only";
import { bookingMode } from "./settings";
import { SRC, capture, getOrder, getPayment, refund, type Order, type Payment } from "./razorpay";
import { recordPayment } from "./stayflexi";
import { alertHotel, sendConfirmation } from "./notify";
import { inr } from "./rules";

export type Settled =
  | "confirmed"   // booked and paid
  | "returned"    // not booked, the money goes back
  | "processing"  // not clear yet: retry, and the hotel has been told
  | "failed"      // the payment itself did not go through
  | "ignored";    // not a booking from this website

export const isOurs = (o: Order | null): o is Order =>
  !!o && o.notes?.src === SRC && o.notes.mode === bookingMode() && !!o.notes.bid;

/**
 * Turn a paid order into a confirmed booking. The guest's browser and Razorpay's
 * webhook can both call this at once or repeatedly. Every step is safe to repeat:
 * Stayflexi ignores a payment id it has seen, and a payment is captured only once.
 *
 * Order matters: record in Stayflexi first, take the money second. If Stayflexi
 * no longer has the room, the money was never taken and Razorpay releases it.
 */
export async function settle(orderId: string, paymentId: string, opts: { quiet?: boolean } = {}): Promise<Settled> {
  const [order, payment] = await Promise.all([getOrder(orderId), getPayment(paymentId)]);
  if (!isOurs(order) || payment.order_id !== order.id) return "ignored";
  if (payment.amount !== order.amount || payment.currency !== "INR") {
    await alertHotel("Payment amount mismatch", `Payment ${payment.id} does not match its order. Nothing was booked.`, order);
    return "processing";
  }
  if (payment.status === "refunded" || payment.amount_refunded > 0) return "returned";
  if (payment.status !== "authorized" && payment.status !== "captured") return "failed";
  const bookingId = order.notes.bid!;

  // Demo never writes to Stayflexi.
  const rec = bookingMode() === "demo" ? "recorded"
    : await recordPayment({ bookingId, paymentId: payment.id, amount: payment.amount, method: payment.method });

  if (rec === "gone" || rec === "cancelled") return release(order, payment, rec);
  if (rec === "unknown") {
    if (!opts.quiet) await alertHotel("Paid booking not confirmed yet", `Stayflexi did not answer clearly for payment ${payment.id} (${inr(payment.amount)}). We will keep retrying. Please check this booking in Stayflexi.`, order);
    return "processing";
  }

  let firstTime = payment.status === "captured" && rec === "recorded";
  if (payment.status === "authorized") {
    try {
      await capture(payment);
      firstTime = true;
    } catch (e) {
      // The other caller may have captured it a moment ago.
      const now = await getPayment(payment.id).catch(() => payment);
      if (now.status !== "captured") {
        if (!opts.quiet) await alertHotel("Booked, but payment not collected", `Booking ${bookingId} is confirmed in Stayflexi but Razorpay has not collected payment ${payment.id}: ${String(e)}. We will keep retrying for 3 hours.`, order);
        return "processing";
      }
    }
  }
  if (firstTime) await sendConfirmation(order, payment);
  return "confirmed";
}

async function release(order: Order, payment: Payment, why: "gone" | "cancelled"): Promise<Settled> {
  if (payment.status === "authorized") {
    await alertHotel("Payment returned, room not booked", `The hold on ${order.notes.bid} had ended before payment ${payment.id} arrived. The money was not collected and Razorpay returns it to the guest. You may want to call the guest and offer another room.`, order);
    return "returned";
  }
  // Already collected. Refund by itself only for a fresh payment that never became a
  // booking. Anything else may be a later cancellation, which needs approval.
  const fresh = Date.now() / 1000 - payment.created_at < 3600;
  if (why === "gone" && fresh) {
    await refund(payment.id, payment.amount, "unconfirmed");
    await alertHotel("Payment refunded, room not booked", `The hold on ${order.notes.bid} had ended before payment ${payment.id} arrived. The full ${inr(payment.amount)} is being refunded.`, order);
    return "returned";
  }
  await alertHotel("Payment needs checking", `Payment ${payment.id} (${inr(payment.amount)}) is collected but Stayflexi shows no active booking ${order.notes.bid}. Please check whether a refund is due.`, order);
  return "processing";
}
