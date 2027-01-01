import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { site, callLink, whatsappLink, bookingLink, BOOKING_SECURE, LANDING_PAGES_LIVE, popularSearches } from "@/lib/config";
import { legalLinks } from "@/components/LegalPage";
import SocialLinks from "@/components/SocialLinks";

const directionsLink = `https://www.google.com/maps/dir/?api=1&destination=${site.geo.lat},${site.geo.lng}`;

const stay = [
  { label: "Rooms", href: "/rooms" },
  { label: "Rooftop & Dining", href: "/restaurant" },
  { label: "Gallery", href: "/gallery" },
  { label: "Videos", href: "/videos" },
  { label: "About the Hotel", href: "/about" },
  { label: "FAQ", href: "/faq" },
];
const explore = [
  { label: "Nearby Attractions", href: "/nearby-attractions" },
  { label: "Jodhpur Travel Blog", href: "/blog" },
  { label: "Contact & Directions", href: "/contact" },
  { label: "Hotel Policies", href: "/hotel-policies" },
];

export default function Footer() {
  const a = site.address;
  return (
    <footer className="bg-ink text-sand/75">
      {/* Closing CTA band */}
      <div className="border-b border-sand/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow text-gold-light/80">Book direct</p>
            <p className="mt-4 font-serif text-3xl text-sand sm:text-4xl">The best rate is always on our own website and on WhatsApp.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={bookingLink} target="_blank" rel="noopener noreferrer" className="btn-brass inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold">
              Check availability <ArrowUpRight size={16} />
            </a>
            <Link href="/booking" className="btn-outline-lux inline-flex items-center rounded-full px-6 py-3.5 font-semibold">Book Direct (Best Rate)</Link>
            <Link href="/booking-inquiry" className="btn-outline-lux inline-flex items-center rounded-full px-6 py-3.5 font-semibold">Group, Family &amp; Wedding Inquiry</Link>
          </div>
        </div>
      </div>

      <div className={`mx-auto grid max-w-7xl gap-12 px-6 py-14 sm:grid-cols-2 ${LANDING_PAGES_LIVE ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
        <div>
          <div className="flex items-center gap-3">
            <Image src="/images/brand/sv-logo.png" alt={`${site.name} logo`} width={385} height={512} className="h-12 w-auto" />
            <span className="flex flex-col leading-none text-sand">
              <span className="text-[10px] font-semibold uppercase tracking-[0.32em] opacity-60">Hotel</span>
              <span className="mt-1 font-serif text-2xl">Siddhi Vinayak</span>
            </span>
          </div>
          <address className="mt-6 text-sm not-italic leading-relaxed">
            {a.street}, {a.locality}, {a.region} {a.postalCode}
          </address>
          <ul className="mt-4 space-y-1.5 text-sm">
            <li><a href={callLink} className="text-sand hover:underline">{site.phone}</a></li>
            <li><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="hover:text-sand">WhatsApp booking</a></li>
            <li><a href={`mailto:${site.email}`} className="hover:text-sand">{site.email}</a></li>
            <li><a href={directionsLink} target="_blank" rel="noopener noreferrer" className="hover:text-sand">Get directions</a></li>
          </ul>
          <SocialLinks className="mt-6" iconSize={18} itemClassName="text-sand/70 hover:text-sand" />
        </div>

        <nav aria-label="Your stay">
          <h4 className="eyebrow mb-5 text-gold-light/80">Your stay</h4>
          <ul className="space-y-2.5 text-sm">
            {stay.map((n) => <li key={n.href}><Link href={n.href} className="hover:text-sand">{n.label}</Link></li>)}
          </ul>
        </nav>

        <nav aria-label="Explore">
          <h4 className="eyebrow mb-5 text-gold-light/80">Explore</h4>
          <ul className="space-y-2.5 text-sm">
            {explore.map((n) => <li key={n.href}><Link href={n.href} className="hover:text-sand">{n.label}</Link></li>)}
          </ul>
          <h4 className="eyebrow mb-5 mt-8 text-gold-light/80">Book Direct</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/booking" className="hover:text-sand">Book Direct (Best Rate)</Link></li>
            <li><Link href="/booking-inquiry" className="hover:text-sand">Group, Family &amp; Wedding Inquiry</Link></li>
          </ul>
        </nav>

        {LANDING_PAGES_LIVE && (
          <nav aria-label="Popular searches">
            <h4 className="eyebrow mb-5 text-gold-light/80">Popular searches</h4>
            <ul className="space-y-2.5 text-sm">
              {popularSearches.map((n) => <li key={n.href}><Link href={n.href} className="hover:text-sand">{n.label}</Link></li>)}
            </ul>
          </nav>
        )}

        <div>
          <h4 className="eyebrow mb-5 text-gold-light/80">Good to know</h4>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-4 border-b border-sand/10 pb-2.5"><dt>Check-in</dt><dd className="text-sand">{site.checkIn}</dd></div>
            <div className="flex justify-between gap-4 border-b border-sand/10 pb-2.5"><dt>Check-out</dt><dd className="text-sand">{site.checkOut}</dd></div>
            <div className="flex justify-between gap-4 border-b border-sand/10 pb-2.5"><dt>Front desk</dt><dd className="text-sand">24 hours</dd></div>
            <div className="flex justify-between gap-4 border-b border-sand/10 pb-2.5"><dt>Railway station</dt><dd className="text-sand">350 m</dd></div>
            <div className="flex justify-between gap-4"><dt>Google rating</dt><dd className="text-sand">{site.rating.value} ({site.rating.count}+)</dd></div>
          </dl>
          <p className="mt-5 text-[11px] text-sand/45">{BOOKING_SECURE}</p>
        </div>
      </div>

      <div className="border-t border-sand/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-6 pb-24 text-xs text-sand/45 sm:flex-row sm:pb-6">
          <p>© {new Date().getFullYear()} {site.legalName}, Jodhpur, Rajasthan.</p>
          <nav aria-label="Policies" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {legalLinks.map((l) => <Link key={l.href} href={l.href} className="hover:text-sand">{l.label}</Link>)}
          </nav>
        </div>
      </div>
    </footer>
  );
}
