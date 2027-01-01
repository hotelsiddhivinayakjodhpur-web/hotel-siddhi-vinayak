import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Cancellation & Refund Policy",
  description: "Free cancellation up to 72 hours before check-in at Hotel Siddhi Vinayak, Jodhpur. How late cancellations, no-shows and refunds work.",
  path: "/refund-policy",
});

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Cancellation & Refund Policy"
      path="/refund-policy"
      updated="1 January 2027"
      intro="You can cancel free of charge up to 72 hours before check-in. This policy covers bookings made and paid for on this website. If you booked through a travel website, that website's cancellation policy applies."
      sections={[
        { title: "How much you get back", items: [
          "72 hours or more before check-in (11:00 AM on your arrival date): everything you paid is refunded.",
          "Less than 72 hours before check-in, or no-show: the first night's charge, including tax, is kept and the rest of what you paid is refunded.",
          "If you paid an advance that is equal to or less than the first night's charge, the advance is not refunded in that case. We do not ask you for more.",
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
