import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Cancellation & Refund Policy",
  description: "Advance payment, free cancellation periods, no-shows and refunds at Hotel Siddhi Vinayak, Jodhpur: 72 hours before check-in, or 15 days in December.",
  path: "/refund-policy",
});

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Cancellation & Refund Policy"
      path="/refund-policy"
      updated="1 January 2027"
      intro="This policy covers bookings made and paid for on this website. If you booked through a travel website, that website's cancellation policy applies."
      sections={[
        { title: "Check-in from January to November", items: [
          "A 30% advance confirms your booking.",
          "Cancel 72 hours or more before check-in: everything you paid is refunded, with no deduction.",
          "Cancel later, or do not arrive: the 30% advance is not refunded.",
        ] },
        { title: "Check-in in December", items: [
          "A 50% advance confirms your booking.",
          "Cancel 15 days or more before check-in: everything you paid is refunded, with no deduction.",
          "Cancel later, or do not arrive: the 50% advance is not refunded.",
        ] },
        { title: "Good to know", items: [
          "Your check-in date decides which rule applies, also for stays that run into another month. Time is counted back from 11:00 AM on the check-in date.",
          "If you book after the free cancellation period has passed, the advance is not refundable from the start. We show this before you pay.",
          "If you paid the full amount and cancel late, only the advance share is kept. The rest is refunded.",
          "If we cannot confirm or honour your booking, everything you paid is refunded.",
        ] },
        { title: "How to cancel", items: [
          "Use the cancellation link in your booking confirmation, or contact us by phone, WhatsApp or email with your booking number.",
          "The time we receive your request decides which rule applies.",
        ] },
        { title: "When the money arrives", items: [
          "Refunds go back to the original payment method through Razorpay.",
          "Once we start the refund, banks usually take 5 to 7 working days to credit it.",
          "If a payment was deducted but no booking was confirmed, it is returned automatically. If you have not received it after 7 working days, contact us with the payment reference.",
        ] },
      ]}
    />
  );
}
