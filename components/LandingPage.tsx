import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarCheck, MessageCircle, Phone, MapPin, Check, ArrowRight, Users } from "lucide-react";
import PageHero from "@/components/PageHero";
import SectionTitle from "@/components/SectionTitle";
import { BreadcrumbSchema, FaqListSchema } from "@/components/Schema";
import { bookingLink, whatsappLink, callLink, site, BOOKING_SECURE } from "@/lib/config";
import { rooms } from "@/lib/data";
import { roomCover } from "@/lib/photos";
import { landings, type Landing } from "@/lib/landing";
import { pageMeta } from "@/lib/seo";

export function landingMetadata(l: Landing): Metadata {
  const meta = pageMeta({ title: l.metaTitle, description: l.metaDescription, path: `/${l.slug}` });
  // Absolute title: these titles already carry the keyword and stay under 60 chars,
  // so the "| Hotel Siddhi Vinayak" template suffix is skipped.
  return {
    ...meta,
    title: { absolute: l.metaTitle },
    openGraph: { ...meta.openGraph, title: l.metaTitle, images: [{ url: l.heroImage }] },
    twitter: { ...meta.twitter, title: l.metaTitle },
  };
}

export default function LandingPage({ l }: { l: Landing }) {
  const featured = l.roomSlugs.map((s) => rooms.find((r) => r.slug === s)).filter((r): r is (typeof rooms)[number] => Boolean(r));
  const others = landings.filter((x) => x.slug !== l.slug);
  const wa = whatsappLink(`Hi! I would like to check room availability at ${site.name} (${l.breadcrumb}).`);

  return (
    <>
      <BreadcrumbSchema items={[{ name: "Home", path: "/" }, { name: l.breadcrumb, path: `/${l.slug}` }]} />
      <FaqListSchema items={l.faqs} />
      <PageHero title={l.h1} subtitle={l.heroSubtitle} image={l.heroImage} />

      {/* Answer-first intro + booking card */}
      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-5 text-lg leading-relaxed text-ink/80">
            {l.intro.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
            <p className="flex items-start gap-2 text-base text-ink/65">
              <MapPin size={18} className="mt-1 shrink-0 text-gold-dark" />
              {site.address.street}, {site.address.locality} {site.address.postalCode}
            </p>
          </div>
          <aside className="rounded-2xl bg-sand/60 p-6 shadow-sm">
            <p className="font-serif text-2xl text-ink">Book direct</p>
            <p className="mt-1 text-sm text-ink/60">Live rates · instant confirmation · no OTA commission</p>
            <a href={bookingLink} target="_blank" rel="noopener noreferrer" className="btn-gold mt-5 flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold">
              <CalendarCheck size={18} /> Check availability
            </a>
            <p className="mt-2 text-center text-[11px] text-ink/45">{BOOKING_SECURE}</p>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-medium text-white transition hover:opacity-90">
              <MessageCircle size={18} /> WhatsApp the hotel
            </a>
            <a href={callLink} className="mt-3 flex items-center justify-center gap-2 rounded-full border border-ink/15 px-6 py-3 font-medium text-ink transition hover:bg-white">
              <Phone size={17} /> {site.phone}
            </a>
            <Link href="/booking-inquiry" className="mt-4 flex items-center justify-center gap-1 text-sm font-medium text-gold-dark hover:underline">
              <Users size={15} /> Group, family or wedding booking
            </Link>
          </aside>
        </div>
      </section>

      {/* Key points + photo */}
      <section className="bg-sand/40 py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2">
          <div>
            <SectionTitle title={l.pointsTitle} align="left" />
            <ul className="space-y-5">
              {l.points.map((pt) => (
                <li key={pt.title} className="flex gap-3">
                  <Check size={20} className="mt-1 shrink-0 text-gold-dark" />
                  <div>
                    <h3 className="font-semibold text-ink">{pt.title}</h3>
                    <p className="text-ink/70">{pt.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src={l.photo.src} alt={l.photo.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* Distances */}
      {l.distances && (
        <section className="bg-white py-16">
          <div className="mx-auto max-w-4xl px-6">
            <SectionTitle title="Distances from the hotel" subtitle="Approximate road distances and travel times from Hotel Siddhi Vinayak." />
            <table className="w-full text-left text-ink/80">
              <thead>
                <tr className="border-b border-ink/15 text-sm uppercase tracking-wider text-ink/55">
                  <th className="py-3 font-medium">Place</th><th className="py-3 font-medium">Distance</th><th className="py-3 font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {l.distances.map((d) => (
                  <tr key={d.place} className="border-b border-ink/10">
                    <td className="py-3 pr-4 font-medium text-ink">{d.place}</td><td className="py-3 pr-4">{d.dist}</td><td className="py-3">{d.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Rooms */}
      <section className="bg-sand/40 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <SectionTitle title="Rooms to choose from" subtitle="Live rates for every room are shown in the booking engine." />
          <div className={`grid gap-6 sm:grid-cols-2 ${featured.length > 2 ? "lg:grid-cols-4" : "lg:grid-cols-2"}`}>
            {featured.map((r) => {
              const img = roomCover(r.slug);
              return (
                <Link key={r.slug} href={`/rooms/${r.slug}`} className="group overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md">
                  {img && (
                    <div className="relative aspect-[4/3]">
                      <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
                    </div>
                  )}
                  <div className="p-5">
                    <h3 className="font-serif text-xl text-ink">{r.name}</h3>
                    <p className="mt-1 text-sm text-ink/60">{r.occupancy} · {r.bed} · {r.size}</p>
                    <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark">View room <ArrowRight size={15} className="transition group-hover:translate-x-1" /></p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-6">
          <SectionTitle title="Frequently asked questions" />
          <div className="divide-y divide-ink/10">
            {l.faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none font-semibold text-ink">{f.q}</summary>
                <p className="mt-2 text-ink/75">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA + related searches */}
      <section className="bg-ink py-16 text-sand">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <p className="font-serif text-3xl">{l.ctaLine}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href={bookingLink} target="_blank" rel="noopener noreferrer" className="btn-gold inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold">
              <CalendarCheck size={18} /> Check availability
            </a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-medium text-white">
              <MessageCircle size={18} /> WhatsApp
            </a>
          </div>
          <nav aria-label="Related" className="mt-10 text-sm text-sand/70">
            <p className="mb-3 uppercase tracking-wider text-sand/50">Also see</p>
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2">
              {others.map((o) => <li key={o.slug}><Link href={`/${o.slug}`} className="hover:text-sand underline-offset-4 hover:underline">{o.breadcrumb}</Link></li>)}
              <li><Link href="/rooms" className="hover:text-sand underline-offset-4 hover:underline">All rooms</Link></li>
              <li><Link href="/nearby-attractions" className="hover:text-sand underline-offset-4 hover:underline">Nearby attractions</Link></li>
            </ul>
          </nav>
        </div>
      </section>
    </>
  );
}
