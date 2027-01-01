import { bookingMode } from "@/lib/booking/settings";
import { json, limited } from "@/lib/booking/http";
import { getOrder, orderPayments } from "@/lib/booking/razorpay";
import { isOurs } from "@/lib/booking/settle";
import { askRefundApproval } from "@/lib/booking/notify";
import { open } from "@/lib/booking/token";

export const dynamic = "force-dynamic";

/** The guest asks to cancel. This only tells the hotel; it cancels and refunds nothing. */
export async function POST(req: Request) {
  const mode = bookingMode();
  if (mode === "off") return json({ error: "off" }, 404);
  if (limited(req, "cancel", 5)) return json({ error: "limited" }, 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const link = open<{ o: string }>("b", b.token);
  if (!link) return json({ error: "invalid" }, 400);
  try {
    const order = await getOrder(link.o);
    if (!isOurs(order)) return json({ error: "invalid" }, 400);
    const demo = order.id.startsWith("demo_");
    const paid = demo ? { id: "demo", amount: order.amount } : (await orderPayments(order.id)).find((p) => p.status === "captured" && !p.amount_refunded);
    if (!paid) return json({ error: "already" }, 409);
    const approve = await askRefundApproval(order, paid, "guest");
    // Demo sends no email, so show the hotel's link to whoever is trying it out.
    return json({ ok: true, ...(mode === "demo" ? { demoApprove: new URL(approve).pathname + new URL(approve).search } : {}) });
  } catch (e) {
    console.error(JSON.stringify({ scope: "booking", event: "cancel_request_failed", error: String(e) }));
    return json({ error: "unavailable" }, 502);
  }
}
