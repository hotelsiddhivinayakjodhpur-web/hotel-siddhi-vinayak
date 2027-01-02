import { bookingMode } from "@/lib/booking/settings";
import { json, limited } from "@/lib/booking/http";
import { checkoutSignatureOk, getOrder, paidOrderMatches } from "@/lib/booking/razorpay";
import { isOurs, settle } from "@/lib/booking/settle";
import { sign } from "@/lib/booking/token";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Called by the guest's browser right after payment. The webhook does the same job if this never arrives. */
export async function POST(req: Request) {
  const mode = bookingMode();
  if (mode === "off") return json({ error: "off" }, 404);
  if (limited(req, "confirm", 30)) return json({ error: "Too many attempts." }, 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const orderId = String(b.orderId ?? "");

  if (mode === "demo" && orderId.startsWith("demo_")) {
    if (!isOurs(await getOrder(orderId))) return json({ error: "invalid" }, 400);
    return json({ state: "confirmed", token: sign("b", { o: orderId }) });
  }

  const paymentId = String(b.paymentId ?? "");
  // With two active API secrets, Razorpay may sign with the one this site does not hold.
  // Then ask Razorpay itself whether this payment paid this order.
  if (!checkoutSignatureOk(orderId, paymentId, String(b.signature ?? ""))) {
    const paid = await paidOrderMatches(orderId, paymentId).catch(() => null);
    if (paid === null) return json({ error: "retry" }, 503);
    if (!paid) return json({ error: "invalid" }, 400);
    console.warn(JSON.stringify({ scope: "booking", event: "signed_with_other_secret", orderId }));
  }
  const token = sign("b", { o: orderId });
  try {
    return json({ state: await settle(orderId, paymentId), token });
  } catch (e) {
    console.error(JSON.stringify({ scope: "booking", event: "confirm_failed", orderId, error: String(e) }));
    return json({ state: "processing", token });
  }
}
