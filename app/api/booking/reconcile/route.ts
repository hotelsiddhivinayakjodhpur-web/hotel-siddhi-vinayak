import { bookingMode, keys } from "@/lib/booking/settings";
import { json } from "@/lib/booking/http";
import { listOrders, orderPayments, type Order } from "@/lib/booking/razorpay";
import { isOurs, settle } from "@/lib/booking/settle";
import { bookingState } from "@/lib/booking/stayflexi";
import { alertHotel, askRefundApproval } from "@/lib/booking/notify";
import { addDays, todayIST } from "@/lib/booking/rules";
import { safeEqual } from "@/lib/booking/token";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Daily check (Vercel cron). Finds bookings that staff cancelled inside Stayflexi
 * while the guest's money is still with us, and asks the hotel to approve a refund.
 * It never refunds by itself. It also retries payments that did not settle.
 */
export async function GET(req: Request) {
  if (!keys.cron() || !safeEqual(req.headers.get("authorization") || "", `Bearer ${keys.cron()}`)) return json({ error: "unauthorized" }, 401);
  const mode = bookingMode();
  if (mode === "off" || mode === "demo") return json({ ok: true, skipped: mode });

  const now = Math.floor(Date.now() / 1000);
  const mine: Order[] = [];
  let complete = false;
  for (let page = 0; page < 20; page++) {
    const items = await listOrders(now - 370 * 86_400, now, page * 100);
    mine.push(...items.filter(isOurs));
    if (items.length < 100) { complete = true; break; }
  }

  const count = { checked: 0, needRefund: 0, unclear: 0, retried: 0 };
  for (const order of mine) {
    try {
      if (order.status === "attempted" && order.created_at > now - 2 * 86_400) {
        for (const p of await orderPayments(order.id)) {
          if (p.status === "authorized") { await settle(order.id, p.id); count.retried++; }
        }
        continue;
      }
      if (order.status !== "paid" || order.notes.checkout! < addDays(todayIST(), -3)) continue;
      const paid = (await orderPayments(order.id)).find((p) => p.status === "captured" && !p.amount_refunded);
      if (!paid) continue;
      count.checked++;
      const state = await bookingState(order.notes.bid!);
      if (state === "cancelled" || state === "missing") { await askRefundApproval(order, paid, "staff"); count.needRefund++; }
      if (state === "unknown") count.unclear++;
    } catch (e) {
      count.unclear++;
      console.error(JSON.stringify({ scope: "booking", event: "reconcile_item_failed", orderId: order.id, error: String(e) }));
    }
  }
  if (count.unclear || !complete) await alertHotel("Daily booking check incomplete", `${count.unclear} website booking(s) could not be checked with Stayflexi today.${complete ? "" : " There were more orders than one run can read."}`);
  return json({ ok: true, complete, ...count });
}
