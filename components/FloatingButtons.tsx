import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/config";

// Desktop: one quiet WhatsApp button. (Call + Book live in the header; the v1
// stack of floating buttons + social rail made the site feel cluttered.)
export default function FloatingButtons() {
  return (
    <a
      data-analytics-location="floating"
      href={whatsappLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with the hotel on WhatsApp"
      className="fixed bottom-6 right-6 z-50 hidden items-center gap-2 rounded-full bg-[#1f9e55] py-3 pl-4 pr-5 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(0,0,0,0.5)] transition hover:bg-[#178a49] sm:flex"
    >
      <MessageCircle size={20} /> WhatsApp us
    </a>
  );
}
