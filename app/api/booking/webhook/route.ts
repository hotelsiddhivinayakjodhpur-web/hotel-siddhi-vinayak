import { bookingMode } from "@/lib/booking/settings";
import { json } from "@/lib/booking/http";
import { webhookSignatureOk } from "@/lib/booking/razorpay";
import { settle } from "@/lib/booking/settle";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Razorpay webhook: confirms the booking even if the guest closed the page after paying. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!webhookSignatureOk(raw, req.headers.get("x-razorpay-signature") || "")) return json({ error: "signature" }, 401);
  if (bookingMode() === "off") return json({ ok: true, skipped: true });
  let event: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string } } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ error: "json" }, 400);
  }
  const p = event.payload?.payment?.entity;
  if (!p?.id || !p.order_id || !["payment.authorized", "payment.captured"].includes(event.event || "")) return json({ ok: true });
  try {
    // A non-2xx answer makes Razorpay send the event again later.
    const state = await settle(p.order_id, p.id, { quiet: true });
    return json({ ok: state !== "processing", state }, state === "processing" ? 503 : 200);
  } catch (e) {
    console.error(JSON.stringify({ scope: "booking", event: "webhook_failed", orderId: p.order_id, error: String(e) }));
    return json({ ok: false }, 503);
  }
}
