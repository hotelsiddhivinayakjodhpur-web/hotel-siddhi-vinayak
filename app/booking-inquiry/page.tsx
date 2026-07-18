import type { Metadata } from "next";
import { CalendarCheck, Clock, MessageCircle, Phone, Users } from "lucide-react";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import BookingInquiryForm from "@/components/BookingInquiryForm";
import { BreadcrumbSchema } from "@/components/Schema";
import { site, callLink, whatsappLink } from "@/lib/config";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Booking Inquiry",
  description:
    "Send a booking inquiry to Hotel Siddhi Vinayak, Jodhpur — for 1 room or 20, families, groups, weddings, corporate and school tours. Our Reservation Team replies with the best quotation.",
  path: "/booking-inquiry",
});

const assurances = [
  { icon: Users, title: "Any Group Size", desc: "1 room or 20 rooms, 2 guests or 60 — every requirement is welcome." },
  { icon: Clock, title: "Fast Response", desc: "We usually reply within 15–30 minutes during business hours." },
  { icon: CalendarCheck, title: "Best Direct Quotation", desc: "Book direct for our best available rate — no OTA commission." },
];

export default function BookingInquiryPage() {
  return (
    <>
      <BreadcrumbSchema
        items={[{ name: "Home", path: "/" }, { name: "Booking Inquiry", path: "/booking-inquiry" }]}
      />
      <PageHero
        title="Booking Inquiry"
        subtitle="Planning your stay? Our Reservation Team will contact you shortly with the best quotation."
        image="/images/rooms/super-deluxe-room/super-deluxe-room-jodhpur-01.webp"
      />

      {/* Assurances */}
      <section className="bg-white py-12" aria-label="Why send an inquiry">
        <div className="mx-auto grid max-w-7xl gap-6 px-6 sm:grid-cols-3">
          {assurances.map((a, i) => (
            <Reveal key={a.title} delay={i * 0.08}>
              <div className="gold-frame h-full rounded-2xl bg-sand/40 p-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gold/15 text-gold-dark">
                  <a.icon size={22} />
                </div>
                <h2 className="font-serif text-lg text-ink">{a.title}</h2>
                <p className="mt-2 text-sm text-ink/60 leading-relaxed">{a.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Form — dark luxury panel */}
      <section className="bg-ink py-14 sm:py-20" data-analytics-location="booking_inquiry">
        <div className="mx-auto max-w-4xl px-6">
          <Reveal>
            <div className="mb-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Reservation Enquiry</p>
              <h2 className="mt-3 font-serif text-3xl text-sand sm:text-4xl">Tell Us About Your Stay</h2>
              <p className="mx-auto mt-3 max-w-2xl text-sand/70 leading-relaxed">
                Fill out the form and our Reservation Team will contact you shortly with the best
                quotation. Only a few details are required — everything else is optional.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <BookingInquiryForm />
          </Reveal>

          {/* Immediate alternatives */}
          <Reveal delay={0.15}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href={callLink}
                className="btn-gold inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
              >
                <Phone size={17} /> Call {site.phone}
              </a>
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
              >
                <MessageCircle size={17} /> WhatsApp Us
              </a>
            </div>
            <p className="mt-4 text-center text-xs text-sand/45">
              Prefer to book instantly? Use our secure booking engine for real-time rates and availability.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
