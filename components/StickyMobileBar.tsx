"use client";
import { usePathname } from "next/navigation";
import { Phone, MessageCircle } from "lucide-react";
import { whatsappLink, callLink, bookingLinkProps, DIRECT_BOOKING, DIRECT_OFFER } from "@/lib/config";

// Mobile bottom bar: Call · WhatsApp as quiet icons, Book Direct as the clear
// primary action. Respects the home-indicator safe area.
export default function StickyMobileBar() {
  // The booking page has its own buttons, which this bar would cover.
  const path = usePathname();
  if (DIRECT_BOOKING && path.startsWith("/booking") && path !== "/booking-inquiry") return null;
  return (
    <nav
      aria-label="Quick booking actions"
      className="fixed inset-x-0 bottom-0 z-40 flex items-stretch gap-2 border-t border-ink/10 bg-sand/95 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur sm:hidden"
    >
      <a href={callLink} aria-label="Call the hotel" className="flex w-14 flex-col items-center justify-center rounded-xl text-ink">
        <Phone size={19} />
        <span className="mt-0.5 text-[10px] font-semibold">Call</span>
      </a>
      <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="flex w-16 flex-col items-center justify-center rounded-xl text-[#178a49]">
        <MessageCircle size={19} />
        <span className="mt-0.5 text-[10px] font-semibold">WhatsApp</span>
      </a>
      <a {...bookingLinkProps} aria-label="Book direct — real-time availability" className="btn-gold flex flex-1 flex-col items-center justify-center rounded-xl py-2.5 text-center">
        <span className="text-sm font-semibold leading-tight">Book Direct</span>
        <span className="text-[10px] leading-tight text-sand/70">10% off · code {DIRECT_OFFER.code}</span>
      </a>
    </nav>
  );
}
