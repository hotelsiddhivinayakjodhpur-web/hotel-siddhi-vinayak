"use client";
import Script from "next/script";
import { useEffect } from "react";
import { bookingLink } from "@/lib/config";
import { GA_EVENTS, trackEvent, pageCtx, domLocation } from "@/lib/analytics";

// GA4 — Google Analytics 4 via gtag.js. The library loads after window load
// (strategy="lazyOnload") so it never blocks first paint / LCP.
const GA_ID = "G-FC631B8GVJ";

// Google Ads native tag — a SECOND destination on the same gtag.js library.
// gtag.js is loaded once (with GA_ID) and each product gets its own config call;
// this is Google's documented multi-destination pattern, so there is no second
// script download. Base tag only: it enables Ads page-load/remarketing signals
// and enhanced-conversion readiness. NO conversion events are sent yet — those
// require the per-action conversion labels from the Ads account.
// Note: `gtag('config','AW-…')` does NOT emit a GA4 page_view, so GA4 page_view
// counting is untouched (config sends the first, PageViewTracker the SPA ones).
const ADS_ID = "AW-486020063";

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

      if (/stayflexi\.com/i.test(href) || href === bookingLink) {
        // Guest pressed Book Now → the Stayflexi engine opens in a new tab.
        const booking_source = domLocation(a);
        const ctx = pageCtx();
        // (1) Widget-open intent — the standard, Ads-importable name…
        trackEvent(GA_EVENTS.BOOKING_WIDGET_OPEN, { booking_source, link_url: href, ...ctx });
        // (2) …plus the legacy `book_now` alias so any Key Event / Ads conversion
        //     still bound to the old name keeps counting during migration.
        trackEvent(GA_EVENTS.BOOK_NOW_LEGACY, { booking_source, link_url: href, ...ctx });
        // (3) Engine launched — the only client-observable "booking_started" for a
        //     direct-link engine is this click (the new tab we cannot instrument).
        //     On our own booking page, BookingFlow sends it when payment opens.
        if (href !== "/booking") trackEvent(GA_EVENTS.BOOKING_STARTED, { booking_source, link_url: href, ...ctx });
      } else if (/^tel:/i.test(href)) {
        trackEvent(GA_EVENTS.PHONE_CLICK, { phone_number: href.replace(/^tel:/i, ""), link_url: href, ...pageCtx() });
      } else if (/wa\.me|api\.whatsapp|whatsapp/i.test(href)) {
        trackEvent(GA_EVENTS.WHATSAPP_CLICK, { button_location: domLocation(a), link_url: href, page_location: window.location.href });
      } else if (/^mailto:/i.test(href)) {
        trackEvent(GA_EVENTS.EMAIL_CLICK, { link_url: href, ...pageCtx() });
      } else if (/\/maps\/dir|maps\.app\.goo\.gl/i.test(href)) {
        // Only the true "Get Directions" link — the Google *reviews* link (…?cid=)
        // is deliberately excluded so it is never mislabelled as directions.
        trackEvent(GA_EVENTS.DIRECTIONS_CLICK, { link_url: href, ...pageCtx() });
      } else if (/^\/rooms\b/.test(href) && /view rooms/.test(text)) {
        trackEvent(GA_EVENTS.VIEW_ROOMS, { link_url: href, ...pageCtx() });
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="lazyOnload"
      />
      {/* Queue stub: tiny inline script, no download. Must exist before the lazy
          gtag.js so early Book / Call / WhatsApp taps are queued, not dropped. */}
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
          gtag('config', '${ADS_ID}');
        `}
      </Script>
    </>
  );
}
