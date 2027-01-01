import type { NextConfig } from "next";

// Same rule as lib/booking/settings.ts, fixed at build time so that every "Book"
// link knows where to point. Changing BOOKING_MODE needs a redeploy.
const directBooking =
  process.env.VERCEL_ENV === "production" ? process.env.BOOKING_MODE === "live" : process.env.BOOKING_MODE !== "off";

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_DIRECT_BOOKING: directBooking ? "1" : "" },
  images: {
    // Serve modern formats first; Next negotiates per-browser. AVIF ~30% smaller
    // than WebP → faster LCP on image-heavy hotel pages.
    formats: ["image/avif", "image/webp"],
    // Responsive breakpoints next/image generates from each master:
    // mobile → tablet → laptop → desktop → retina. `sizes` on each <Image>
    // picks the right one per viewport.
    deviceSizes: [360, 640, 768, 1024, 1280, 1536, 1920],
    imageSizes: [96, 160, 256, 384],
    // Local /images/** are used in production; Unsplash kept only until the last
    // placeholder is swapped, then this entry is removed.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default nextConfig;
