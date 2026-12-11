import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail, MessageCircle, Navigation, CalendarCheck, Train } from "lucide-react";
import { site, nav, callLink, whatsappLink, bookingLink, BOOKING_TAGLINE, BOOKING_SECURE } from "@/lib/config";
import SocialLinks from "@/components/SocialLinks";

const directionsLink = `https://www.google.com/maps/dir/?api=1&destination=${site.geo.lat},${site.geo.lng}`;

export default function Footer() {
  const a = site.address;
  return (
    <footer className="bg-ink text-sand/80">
      <div className="mx-auto max-w-7xl px-6 py-14 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-1">
          <div className="flex items-center gap-3">
            <Image src="/images/brand/sv-logo.png" alt={`${site.name} logo`} width={385} height={512} className="h-12 w-auto" />
            <h3 className="font-serif text-2xl text-gold">{site.name}</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed">{site.tagline}</p>
          <a
            href={bookingLink}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <CalendarCheck size={16} /> Book Now
          </a>
          <p className="mt-2 text-[11px] text-sand/55">{BOOKING_TAGLINE} · {BOOKING_SECURE}</p>
          <p className="mt-5 text-gold font-medium uppercase tracking-wider text-xs">Follow Us</p>
          <SocialLinks className="mt-3" iconSize={20} showLabels itemClassName="text-sand/80 hover:text-gold" />
        </div>

        <nav aria-label="Footer">
          <h4 className="text-gold font-medium uppercase tracking-wider text-sm mb-4">Explore</h4>
          <ul className="space-y-2 text-sm">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-gold">{n.label}</Link>
              </li>
            ))}
          </ul>
          <h4 className="text-gold font-medium uppercase tracking-wider text-sm mt-6 mb-4">Book Direct</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/booking" className="hover:text-gold">Book Direct (Best Rate)</Link></li>
            <li><Link href="/booking-inquiry" className="hover:text-gold">Group, Family &amp; Wedding Inquiry</Link></li>
          </ul>
        </nav>

        <div>
          <h4 className="text-gold font-medium uppercase tracking-wider text-sm mb-4">Contact</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2"><MapPin size={18} className="shrink-0 text-gold" /><span>{a.street}, {a.locality}, {a.region} {a.postalCode}</span></li>
            <li className="flex gap-2"><Train size={18} className="shrink-0 text-gold" /><span>350 m from Jodhpur Railway Station</span></li>
            <li className="flex gap-2"><Phone size={18} className="shrink-0 text-gold" /><a href={callLink} className="hover:text-gold">{site.phone}</a></li>
            <li className="flex gap-2"><MessageCircle size={18} className="shrink-0 text-gold" /><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="hover:text-gold">WhatsApp Booking</a></li>
            <li className="flex gap-2"><Mail size={18} className="shrink-0 text-gold" /><a href={`mailto:${site.email}`} className="hover:text-gold">{site.email}</a></li>
            <li className="flex gap-2"><Navigation size={18} className="shrink-0 text-gold" /><a href={directionsLink} target="_blank" rel="noopener noreferrer" className="hover:text-gold">Get Directions</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-gold font-medium uppercase tracking-wider text-sm mb-4">Stay Info</h4>
          <ul className="space-y-2 text-sm">
            <li>Check-in: {site.checkIn} <span className="text-sand/55">(early check-in on request)</span>{/* VERIFY */}</li>
            <li>Check-out: {site.checkOut}</li>
            <li>Best Available Rate · book direct</li>
            <li>{site.rating.count}+ Guest Reviews</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-sand/10">
        <div className="mx-auto max-w-7xl px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-sand/50">
          <p>© {new Date().getFullYear()} {site.legalName}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/hotel-policies" className="hover:text-gold">Hotel Policies</Link>
            <span aria-hidden="true">·</span>
            <span>Jodhpur, Rajasthan, India</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
