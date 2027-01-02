import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { site, BUSINESS_NAME } from "@/lib/config";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Privacy Policy",
  description: "What personal information Hotel Siddhi Vinayak, Jodhpur collects when you enquire, book or browse, why we use it and who we share it with.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      path="/privacy"
      updated="1 January 2027"
      intro={`This policy explains what information ${site.name}, operated by ${BUSINESS_NAME}, collects through this website and during your booking, and how we use it. We do not sell your personal information.`}
      sections={[
        { title: "What we collect", items: [
          "Booking and enquiry details: your name, mobile number, email, city, stay dates, number of guests and any requests you add.",
          "Payment details: the amount, payment reference and status. Card, UPI and bank details are entered with Razorpay, and we do not store them.",
          "Identity documents: government photo ID, checked at the hotel when you arrive, as the law requires.",
          "Website usage: pages viewed, device and browser type, approximate location, and the ad or website that brought you here, collected with cookies and similar tools.",
        ] },
        { title: "How we use it", items: [
          "To confirm and manage your booking, answer enquiries, take payments and make refunds.",
          "To contact you about your stay by phone, WhatsApp or email.",
          "To meet legal, tax and guest-registration duties.",
          "To prevent misuse, and to improve our website and measure our advertising.",
        ] },
        { title: "Who we share it with", items: [
          "Stayflexi, which runs our reservation system.",
          "Razorpay, which processes online payments and refunds.",
          "Providers that host our website, store enquiries, and send emails and WhatsApp messages for us.",
          "Google and Meta, for website analytics and advertising measurement.",
          "Government authorities, when the law requires it.",
        ] },
        { title: "How long we keep it", items: [
          "We keep booking and payment records for as long as needed to manage your stay and meet legal, tax and accounting duties. We keep enquiries only as long as needed to help you.",
        ] },
        { title: "Your choices", items: [
          "You can ask us to show, correct or delete your personal information. We may need to keep records that the law requires.",
          "You can block or delete cookies in your browser settings. The website will still work.",
          "For any privacy question or complaint, contact us using the details below.",
        ] },
      ]}
    />
  );
}
