import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookingMode } from "@/lib/booking/settings";
import { getOrder, orderPayments } from "@/lib/booking/razorpay";
import { isOurs } from "@/lib/booking/settle";
import { cancelText, policyRefund } from "@/lib/booking/notify";
import { open } from "@/lib/booking/token";
import { inr, todayIST } from "@/lib/booking/rules";
import { callLink, site, whatsappLink } from "@/lib/config";
import BookingHeader, { TestBanner } from "@/components/booking/BookingHeader";
import StayDetails from "@/components/booking/StayDetails";
import CancelRequest from "@/components/booking/CancelRequest";
import TrackPurchase from "@/components/booking/TrackPurchase";

export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function ConfirmedPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const mode = bookingMode();
  const link = mode === "off" ? null : open<{ o: string }>("b", t);
  if (!link || !t) notFound();
  const order = await getOrder(link.o);
  if (!isOurs(order)) notFound();

  const demo = order.id.startsWith("demo_");
  const payments = await orderPayments(order.id);
  const taken = payments.find((p) => p.status === "captured" || p.status === "refunded");
  const refunded = taken?.amount_refunded ?? 0;
  const waiting = payments.some((p) => p.status === "authorized");
  const bid = order.notes.bid!;
  const contact = (
    <p className="mt-6 text-ink/80">
      Questions? Call <a href={callLink} className="font-semibold underline underline-offset-4">{site.phone}</a> or{" "}
      <a href={whatsappLink(`Hi! My booking number is ${bid}.`)} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">WhatsApp us</a> with booking number {bid}.
    </p>
  );

  let title = "Payment not completed";
  let text = "We have no completed payment for this booking, so the room is not booked. If money was deducted, it is returned automatically.";
  const ok = (demo || !!taken) && refunded === 0;
  if (ok) { title = "Your booking is confirmed"; text = "Please carry a valid government photo ID for every guest. A PAN card is not accepted."; }
  else if (refunded > 0) { title = "Your refund has started"; text = `${inr(refunded)} is going back to your original payment method. Banks usually take 5 to 7 working days.`; }
  else if (waiting) { title = "We are checking your payment"; text = "Your bank has approved the payment, but the room is not confirmed yet. Please do not pay again. Refresh this page in a minute. If the room cannot be confirmed, your money is returned."; }

  return (
    <div className="bg-sand">
      {ok && mode === "live" && <TrackPurchase id={bid} total={Number(order.notes.total) / 100} paid={taken!.amount / 100} />}
      <BookingHeader title={title}><p className="mt-4 max-w-2xl text-lg text-sand/85">{text}</p></BookingHeader>
      <TestBanner mode={mode} />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-6 sm:py-14">
        {ok && <StayDetails order={order} paid={demo ? order.amount : taken!.amount} />}
        {ok && <p className="mt-5 font-semibold text-ink">{cancelText(order.notes, order.created_at * 1000)}</p>}
        {contact}
        {ok && order.notes.checkin! >= todayIST() && (
          <div className="mt-8 border-t border-ink/10 pt-8"><CancelRequest token={t} due={inr(policyRefund(order, order.amount))} /></div>
        )}
      </div>
    </div>
  );
}
