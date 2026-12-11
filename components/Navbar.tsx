"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, Phone, MessageCircle, ArrowUpRight } from "lucide-react";
import { site, callLink, bookingLink, whatsappLink } from "@/lib/config";
import SocialLinks from "@/components/SocialLinks";

const primary = [
  { label: "Rooms", href: "/rooms" },
  { label: "Rooftop & Dining", href: "/restaurant" },
  { label: "Gallery", href: "/gallery" },
  { label: "Explore Jodhpur", href: "/nearby-attractions" },
  { label: "About", href: "/about" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

const mobileExtra = [
  { label: "Home", href: "/" },
  { label: "Book Direct", href: "/booking" },
  { label: "Group & Wedding Inquiry", href: "/booking-inquiry" },
  { label: "Videos", href: "/videos" },
  { label: "FAQ", href: "/faq" },
  { label: "Hotel Policies", href: "/hotel-policies" },
];

// Detail pages start on a light background (no photo hero), so the header must
// be solid from the top there.
const solidFromTop = (p: string) => /^\/(rooms|blog|attractions)\/[^/]+/.test(p);

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname() || "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const solid = scrolled || open || solidFromTop(pathname);
  const fg = solid ? "text-ink" : "text-sand";

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${solid ? "bg-sand/95 shadow-[0_1px_0_rgba(20,17,43,0.08)] backdrop-blur" : "bg-transparent"}`}>
      {/* Utility strip — desktop only, hides once scrolled */}
      <div className={`hidden overflow-hidden border-b transition-all duration-300 lg:block ${scrolled ? "max-h-0 border-transparent" : "max-h-10"} ${solid ? "border-ink/10" : "border-sand/15"}`}>
        <div className={`mx-auto flex max-w-7xl items-center justify-between px-6 py-2 text-[12px] tracking-wide ${solid ? "text-ink/60" : "text-sand/75"}`}>
          <p>350 m from Jodhpur Railway Station · 24-hour front desk · Free parking</p>
          <div className="flex items-center gap-5">
            <a href={callLink} className="hover:underline">{site.phone}</a>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="hover:underline">WhatsApp</a>
            <SocialLinks iconSize={14} className="gap-3" itemClassName={solid ? "hover:text-ink" : "hover:text-sand"} />
          </div>
        </div>
      </div>

      <div className={`mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 transition-all duration-300 sm:px-6 ${scrolled ? "py-2.5" : "py-3.5"}`}>
        <Link href="/" aria-label={`${site.name} — home`} className="flex shrink-0 items-center gap-3">
          <Image src="/images/brand/sv-logo.png" alt={`${site.name} logo`} width={385} height={512} priority className="h-10 w-auto sm:h-11" />
          <span className={`flex flex-col leading-none ${fg}`}>
            <span className="text-[10px] font-semibold uppercase tracking-[0.32em] opacity-70">Hotel</span>
            <span className="mt-1 font-serif text-[1.35rem] sm:text-2xl">Siddhi Vinayak</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-7 xl:gap-8">
            {primary.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`nav-link text-[14px] font-medium transition-opacity hover:opacity-100 ${fg} ${active ? "opacity-100" : "opacity-80"}`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={bookingLink}
            target="_blank"
            rel="noopener noreferrer"
            className={`hidden items-center gap-1.5 rounded-full px-5 py-2.5 text-[14px] font-semibold sm:inline-flex ${solid ? "btn-gold" : "btn-brass"}`}
          >
            Book Direct <ArrowUpRight size={15} />
          </a>
          <button
            className={`flex h-11 w-11 items-center justify-center rounded-full lg:hidden ${fg}`}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="h-[calc(100dvh-64px)] overflow-y-auto border-t border-ink/10 bg-sand px-6 pb-28 pt-4 lg:hidden">
          <ul>
            {[...primary, ...mobileExtra].map((item) => (
              <li key={item.href} className="border-b border-ink/10">
                <Link
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`flex min-h-[52px] items-center justify-between font-serif text-xl ${pathname === item.href ? "text-gold-dark" : "text-ink"}`}
                >
                  {item.label}
                  <ArrowUpRight size={16} className="opacity-40" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <a href={callLink} className="btn-ghost-dark flex items-center justify-center gap-2 rounded-full py-3 font-semibold"><Phone size={16} /> Call</a>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn-ghost-dark flex items-center justify-center gap-2 rounded-full py-3 font-semibold"><MessageCircle size={16} /> WhatsApp</a>
          </div>
          <p className="mt-6 text-sm text-ink/60">{site.address.street}, {site.address.locality} {site.address.postalCode}</p>
          <SocialLinks className="mt-4" iconSize={20} showLabels itemClassName="text-ink/70 hover:text-ink" />
        </nav>
      )}
    </header>
  );
}
