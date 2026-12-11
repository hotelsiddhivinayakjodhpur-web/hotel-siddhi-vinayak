import DirectOffer from "@/components/DirectOffer";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Users, Maximize, BedDouble, Phone, MessageCircle, ArrowLeft, CalendarCheck } from "lucide-react";
import Reveal from "@/components/Reveal";
import { rooms } from "@/lib/data";
import { roomImages } from "@/lib/images";
import { roomPhotos } from "@/lib/photos";
import { site, whatsappLink, callLink, bookingLink, PHOTOS_READY } from "@/lib/config";

export function generateStaticParams() {
  return rooms.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = rooms.find((x) => x.slug === slug);
  if (!r) return {};
  return {
    title: r.name,
    description: `${r.name} at Hotel Siddhi Vinayak, Jodhpur — ${r.occupancy.toLowerCase()}, ${r.bed.toLowerCase()}, ${r.size}. ${r.description} Contact us for the best available rate.`,
    alternates: { canonical: `/rooms/${r.slug}` },
    openGraph: { title: `${r.name} — Hotel Siddhi Vinayak`, description: r.description, images: [r.image], type: "website" },
  };
}

export default async function RoomCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = rooms.find((x) => x.slug === slug);
  if (!r) notFound();

  const gallery = roomPhotos[r.slug]?.length
    ? roomPhotos[r.slug]
    : PHOTOS_READY && roomImages[r.slug]?.length
    ? roomImages[r.slug]
    : [{ src: r.image, alt: `${r.name} at Hotel Siddhi Vinayak, Jodhpur`, width: 1400, height: 933 }];

  const roomSchema = {
    "@context": "https://schema.org",
    "@type": "HotelRoom",
    name: r.name,
    description: r.description,
    url: `${site.url}/rooms/${r.slug}`,
    image: gallery.map((g) => `${site.url}${g.src}`),
    occupancy: { "@type": "QuantitativeValue", maxValue: parseInt(r.occupancy, 10) || undefined, unitText: "Guests" },
    bed: r.bed,
    amenityFeature: r.amenities.map((a) => ({ "@type": "LocationFeatureSpecification", name: a, value: true })),
    isPartOf: { "@type": "Hotel", name: site.name, url: site.url },
    // No fixed price — rates are dynamic via the Stayflexi booking engine. The
    // Offer points guests to the live engine for today's rate + availability.
    offers: {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      url: bookingLink,
    },
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.url },
      { "@type": "ListItem", position: 2, name: "Rooms", item: `${site.url}/rooms` },
      { "@type": "ListItem", position: 3, name: r.name, item: `${site.url}/rooms/${r.slug}` },
    ],
  };

  const enquiry = whatsappLink(`Hi! I'd like to enquire about the ${r.name} at Hotel Siddhi Vinayak. Please share the best available rate and availability.`);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(roomSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />

      <section className="pt-32 pb-24 bg-sand">
        <div className="mx-auto max-w-7xl px-6">
          <Link href="/rooms" className="inline-flex items-center gap-1 text-gold-dark hover:gap-2 transition-all mb-6">
            <ArrowLeft size={16} /> All Rooms
          </Link>

          {/* Gallery — editorial mosaic: hero shot + four supporting frames,
              remaining photos in a row below. */}
          <div className="grid auto-rows-[140px] grid-cols-2 gap-3 sm:auto-rows-[200px] lg:grid-cols-4">
            {gallery.slice(0, 5).map((g, i) => (
              <div key={g.src} className={`group relative overflow-hidden rounded-2xl bg-stone-200 ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
                <Image src={g.src} alt={g.alt} fill priority={i === 0} loading={i === 0 ? undefined : "lazy"} className="object-cover img-zoom" sizes={i === 0 ? "(max-width:1024px) 100vw, 50vw" : "(max-width:1024px) 50vw, 25vw"} />
              </div>
            ))}
          </div>
          {gallery.length > 5 && (
            <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
              {gallery.slice(5).map((g) => (
                <div key={g.src} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-stone-200">
                  <Image src={g.src} alt={g.alt} fill loading="lazy" className="object-cover img-zoom" sizes="20vw" />
                </div>
              ))}
            </div>
          )}

          {/* Details */}
          <div className="mt-10 grid gap-10 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-serif text-4xl text-ink sm:text-5xl">{r.name}</h1>
                <span className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold-dark">{r.highlight}</span>
              </div>
              <p className="mt-3 text-ink">
                <span className="font-serif text-2xl text-gold-dark">Live rates &amp; availability</span>
                <span className="mt-1 block text-sm text-ink/55">Rates update in real time from our booking engine — tap Book Now for today's rate.</span>
              </p>
              <p className="mt-4 text-ink/75 leading-relaxed text-lg">{r.description}</p>
              <div className="mt-6 flex flex-wrap gap-2.5 text-sm font-medium">
                <span className="inline-flex items-center gap-2 rounded-full bg-sand px-4 py-2 text-ink/75"><Maximize size={16} className="text-gold-dark" /> {r.size}</span>
                <span className="inline-flex items-center gap-2 rounded-full bg-sand px-4 py-2 text-ink/75"><Users size={16} className="text-gold-dark" /> {r.occupancy}</span>
                <span className="inline-flex items-center gap-2 rounded-full bg-sand px-4 py-2 text-ink/75"><BedDouble size={16} className="text-gold-dark" /> {r.bed}</span>
              </div>
              <h2 className="mt-8 font-serif text-2xl text-ink">Room Amenities</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 text-ink/75 sm:grid-cols-3">
                {r.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-2"><Check size={16} className="text-gold-dark" /> {a}</li>
                ))}
              </ul>
            </div>

            {/* Booking card */}
            <Reveal className="lg:col-span-1">
              <div className="sticky top-28 rounded-3xl bg-white p-7 shadow-luxe">
                <p className="font-serif text-2xl text-ink">{r.name}</p>
                <p className="mt-1 text-sm text-ink/60">{r.count} {r.count > 1 ? "rooms" : "room"} of this type</p>
                <p className="mt-4 font-serif text-2xl text-gold-dark">Live Rates &amp; Availability</p>
                <p className="text-xs text-ink/55">Real-time pricing from our booking engine.</p>
                <p className="mt-1 text-xs text-ink/55">Best rate guaranteed when you book direct — no OTA commission.</p>
                <DirectOffer className="mt-3" />
                <a href={bookingLink} target="_blank" rel="noopener noreferrer" className="btn-gold mt-5 flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold">
                  <CalendarCheck size={18} /> Check Availability &amp; Book
                </a>
                <p className="mt-2 text-center text-[11px] text-ink/45">Real-time rates &amp; availability · Secure booking powered by Stayflexi</p>
                <a href={enquiry} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#1f9e55] px-6 py-3 font-medium text-white transition hover:bg-[#178a49]">
                  <MessageCircle size={18} /> Enquire on WhatsApp
                </a>
                <a href={callLink} className="btn-ghost-dark mt-3 flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold">
                  <Phone size={17} /> Call Now
                </a>
                <Link href="/contact" className="mt-3 flex items-center justify-center gap-2 rounded-full border border-ink/15 px-6 py-3 font-medium text-ink transition hover:bg-sand">
                  Send an Enquiry
                </Link>
                <Link href="/booking-inquiry" className="mt-3 block text-center text-sm font-medium text-gold-dark hover:underline">
                  Need 2+ rooms, a group or a wedding block? Send a booking inquiry
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
