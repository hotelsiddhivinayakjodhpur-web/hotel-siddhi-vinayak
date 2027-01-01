import "server-only";

/**
 * Which booking flow the site runs. Set with BOOKING_MODE:
 *   live  production only. Real Stayflexi bookings, real Razorpay payments.
 *   test  preview only. Real Stayflexi holds, Razorpay Test Mode money.
 *   demo  preview default. Nothing is written to Stayflexi.
 *   off   the old Stayflexi page. Production default.
 * next.config.ts applies the same rule at build time for the "Book" links.
 */
export type Mode = "live" | "test" | "demo" | "off";

/** What guests may choose to pay online. The advance percentage is in rules.ts. */
export const PAY_OPTIONS = ["advance", "full"] as const;
export type PayOption = (typeof PAY_OPTIONS)[number];

export const CHECK_IN_TIME = "11:00:00";
export const CHECK_OUT_TIME = "11:00:00";
export const MAX_ROOMS = 5;
export const MAX_NIGHTS = 30;

/**
 * Whether Stayflexi's priceMap is for the whole stay or one night. The docs do
 * not say. Until a real two-night search settles it this stays null, and
 * `problems()` keeps real bookings switched off.
 */
export const PRICE_BASIS: "stay" | "night" | null = null;

const env = (name: string) => process.env[name]?.trim() || "";

export const keys = {
  stayflexi: () => env("STAYFLEXI_BOOKING_API_KEY"),
  pmsId: () => env("STAYFLEXI_PMS_ID"),
  razorpayId: () => env("RAZORPAY_KEY_ID"),
  razorpaySecret: () => env("RAZORPAY_KEY_SECRET"),
  webhookSecret: () => env("RAZORPAY_WEBHOOK_SECRET"),
  signing: () => env("BOOKING_SIGNING_SECRET"),
  cron: () => env("CRON_SECRET"),
};

function requestedMode(): Mode {
  const want = env("BOOKING_MODE");
  if (want === "off") return "off";
  if (process.env.VERCEL_ENV === "production") return want === "live" ? "live" : "off";
  return want === "test" ? "test" : "demo";
}

/** Names of whatever still stops real bookings. Never returns a value. */
export function problems(mode: Mode = requestedMode()): string[] {
  if (mode === "off" || mode === "demo") return [];
  const out: string[] = [];
  const need = [
    "STAYFLEXI_BOOKING_API_KEY", "STAYFLEXI_PMS_ID", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET",
    "RAZORPAY_WEBHOOK_SECRET", "BOOKING_SIGNING_SECRET",
  ];
  if (mode === "live") need.push("RESEND_API_KEY", "RESEND_FROM", "CRON_SECRET");
  for (const n of need) if (!env(n)) out.push(n);
  if (env("BOOKING_SIGNING_SECRET") && env("BOOKING_SIGNING_SECRET").length < 32) out.push("BOOKING_SIGNING_SECRET (too short)");
  // A test key in production would confirm rooms without money, and a live key
  // on a preview would charge real cards.
  const prefix = mode === "live" ? "rzp_live_" : "rzp_test_";
  if (env("RAZORPAY_KEY_ID") && !env("RAZORPAY_KEY_ID").startsWith(prefix)) out.push(`RAZORPAY_KEY_ID (must start with ${prefix})`);
  if (PRICE_BASIS === null) out.push("PRICE_BASIS (not verified with a real search)");
  return out;
}

/** The mode in force. Anything missing falls back to the old Stayflexi page. */
export function bookingMode(): Mode {
  const mode = requestedMode();
  const missing = problems(mode);
  if (missing.length) {
    console.error(JSON.stringify({ scope: "booking", event: "not_ready", mode, missing }));
    return "off";
  }
  return mode;
}

/** Demo uses Razorpay Test Mode checkout when test keys are present. */
export function razorpayActive(): boolean {
  const mode = bookingMode();
  if (mode === "live" || mode === "test") return true;
  return mode === "demo" && keys.razorpayId().startsWith("rzp_test_") && !!keys.razorpaySecret();
}
