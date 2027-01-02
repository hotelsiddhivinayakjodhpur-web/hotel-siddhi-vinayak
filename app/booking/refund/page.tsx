import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookingMode } from "@/lib/booking/settings";
import { getOrder } from "@/lib/booking/razorpay";
import { isOurs } from "@/lib/booking/settle";
import { open } from "@/lib/booking/token";
import { inr } from "@/lib/booking/rules";
import BookingHeader, { TestBanner } from "@/components/booking/BookingHeader";
import StayDetails from "@/components/booking/StayDetails";
import ApproveRefund from "@/components/booking/ApproveRefund";

export const metadata: Metadata = { title: "Refund approval", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/** Opened from the hotel's email. Opening it changes nothing; the button does. */
export default async function RefundPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const mode = bookingMode();
  const link = mode === "off" ? null : open<{ o: string; due: number }>("r", t);
  if (!link || !t) notFound();
  const order = await getOrder(link.o);
  if (!isOurs(order)) notFound();
  return (
    <div lang="hi" className="bg-sand">
      <BookingHeader title="Refund की मंज़ूरी"><p className="mt-4 max-w-2xl text-lg text-sand/85">नीचे का button दबाने तक कुछ cancel या refund नहीं होगा।</p></BookingHeader>
      <TestBanner mode={mode} />
      <div className="mx-auto max-w-3xl space-y-8 px-5 py-10 sm:px-6 sm:py-14">
        <StayDetails order={order} paid={order.amount} />
        <ApproveRefund token={t} due={inr(link.due)} full={inr(order.amount)} />
      </div>
    </div>
  );
}
