import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

// Self-hosted via next/font — no render-blocking Google Fonts request (CWV win),
// no layout shift (size-adjust fallback), premium luxury pairing.
const serif = Fraunces({
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  variable: "--font-serif",
  display: "swap",
});
const sans = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});
import Footer from "@/components/Footer";
import FloatingButtons from "@/components/FloatingButtons";
import StickyMobileBar from "@/components/StickyMobileBar";
import { LocalBusinessSchema, OrganizationSchema, WebsiteSchema } from "@/components/Schema";
import Analytics from "@/components/Analytics";
import BookingConversion from "@/components/BookingConversion";
import MetaPixel from "@/components/MetaPixel";
import PageViewTracker from "@/components/PageViewTracker";
import { Suspense } from "react";
import { site } from "@/lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} Jodhpur | Official Site, Near Railway Station`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  keywords: [
    "Hotel Siddhi Vinayak", "hotels in Jodhpur", "budget hotel Jodhpur",
    "hotel near Jodhpur railway station", "Jodhpur accommodation", "stay in Jodhpur Rajasthan",
  ],
  authors: [{ name: site.name }],
  alternates: { canonical: site.url },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: site.url,
    siteName: site.name,
    title: `${site.name} Jodhpur | Official Site, Near Railway Station`,
    description: site.description,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Hotel Siddhi Vinayak — budget hotel near Jodhpur Railway Station" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} Jodhpur | Official Site`,
    description: site.description,
    images: ["/og-image.jpg"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:font-semibold focus:text-sand focus:shadow-lg"
        >
          Skip to main content
        </a>
        <Analytics />
        <BookingConversion />
        <MetaPixel />
        <Suspense fallback={null}>
          <PageViewTracker />
        </Suspense>
        <OrganizationSchema />
        <WebsiteSchema />
        <LocalBusinessSchema />
        <Navbar />
        {/* pb on mobile reserves space for the sticky bottom action bar */}
        <main id="main" tabIndex={-1} className="pb-16 sm:pb-0">{children}</main>
        <Footer />
        <FloatingButtons />
        <StickyMobileBar />
      </body>
    </html>
  );
}
