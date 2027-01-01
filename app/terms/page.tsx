import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { site, BUSINESS_NAME } from "@/lib/config";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Terms & Conditions",
  description: "Terms for booking and staying at Hotel Siddhi Vinayak, Jodhpur: prices, payment, check-in, ID, house rules and jurisdiction.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      path="/terms"
      updated="1 January 2027"
      intro={`These terms apply when you book a room at ${site.name}, Jodhpur, through this website. The hotel is operated by ${BUSINESS_NAME}. By completing a booking you agree to these terms, our cancellation and refund policy, and our hotel policies.`}
      sections={[
        { title: "Booking and confirmation", items: [
          "A booking is confirmed only when you see the confirmation with your booking number. Selecting a room or starting a payment does not confirm it.",
          "Please give the correct name, mobile number, email, dates and number of guests. The booking is for the registered guests only.",
          "If a payment goes through but we cannot confirm your room, the full amount is returned to your original payment method.",
        ] },
        { title: "Prices and payment", items: [
          "Prices are in Indian Rupees (INR). The total, including taxes, is shown before you pay.",
          "Depending on the option you choose, you pay the full amount or an advance online. Any balance is payable at the hotel at check-in.",
          "Online payments are processed by Razorpay. We do not see or store your full card number, CVV, UPI PIN or bank password.",
          "Meals, extra bedding and other services that are not listed in your booking are charged separately at the hotel.",
        ] },
        { title: "Check-in and check-out", items: [
          "Check-in is from 11:00 AM. Check-out is by 11:00 AM on the departure date.",
          "Arrival from 9:00 AM is free of charge, subject to room availability. Arrival before 9:00 AM is charged at 30% of the first night's room rent.",
          "All guests must show valid government photo ID. A PAN card is not accepted. Foreign nationals must show a valid passport and visa.",
        ] },
        { title: "During your stay", items: [
          "Visitors are not allowed inside guest rooms.",
          "Smoking, alcohol, gambling, drugs and any illegal activity are strictly prohibited.",
          "Outside food and food delivery are not permitted.",
          "Pets are allowed only with their owner, and must be on a leash or under the owner's control.",
          "Guests are responsible for damage they cause to hotel property.",
        ] },
        { title: "Changes and cancellation", items: [
          "To change or cancel a booking, contact us by phone, WhatsApp or email with your booking number. Changes depend on availability and the price for the new dates.",
          "Cancellations, no-shows and refunds follow our cancellation and refund policy.",
        ] },
        { title: "Law and disputes", items: [
          "These terms are governed by the laws of India. Disputes are subject to the jurisdiction of the courts at Jodhpur, Rajasthan.",
        ] },
      ]}
    />
  );
}
