"use client";
import Script from "next/script";
import { useEffect } from "react";
import { GA_EVENTS, trackEvent } from "@/lib/analytics";

// GA4 — Google Analytics 4 via gtag.js. Loaded after the page is interactive
// (strategy="afterInteractive") so it never blocks first paint / LCP.
const GA_ID = "G-FC631B8GVJ";

export default function Analytics() {
  // Delegated click tracking for the conversion CTAs. ONE capture-phase listener
  // covers every instance of these links site-wide (header, hero, footer, sticky
  // bar, room cards, booking page…) without touching each component. Each branch
  // is mutually exclusive, and trackEvent() de-dupes, so a click never emits the
  // same event twice.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const text = (a.textContent || "").trim().toLowerCase().slice(0, 60);

      if (/stayflexi\.com/i.test(href)) {
        // Guest opened the Stayflexi booking engine. `booking_started` is NOT
        // fired here — that only comes from a real Stayflexi signal.
        trackEvent(GA_EVENTS.BOOKING_WIDGET_OPEN, { cta: "book_now", link_url: href, link_text: text });
      } else if (/^tel:/i.test(href)) {
        trackEvent(GA_EVENTS.PHONE_CLICK, { cta: "call_now", link_url: href });
      } else if (/wa\.me|api\.whatsapp|whatsapp/i.test(href)) {
        trackEvent(GA_EVENTS.WHATSAPP_CLICK, { cta: "whatsapp", link_url: href, link_text: text });
      } else if (/^mailto:/i.test(href)) {
        trackEvent(GA_EVENTS.EMAIL_CLICK, { cta: "email", link_url: href });
      } else if (/\/maps\/dir|maps\.app\.goo\.gl/i.test(href)) {
        // Only the true "Get Directions" link — the Google *reviews* link (…?cid=)
        // is deliberately excluded so it is never mislabelled as directions.
        trackEvent(GA_EVENTS.DIRECTIONS_CLICK, { cta: "directions", link_url: href });
      } else if (/^\/rooms\b/.test(href) && /view rooms/.test(text)) {
        trackEvent(GA_EVENTS.VIEW_ROOMS, { cta: "view_rooms_and_rates", link_url: href });
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
        `}
      </Script>
    </>
  );
}
