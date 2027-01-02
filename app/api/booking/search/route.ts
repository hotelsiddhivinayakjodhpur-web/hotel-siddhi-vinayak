import { bookingMode } from "@/lib/booking/settings";
import { json, limited, parseStay } from "@/lib/booking/http";
import { safeError, searchOffers } from "@/lib/booking/stayflexi";

/** Our own messages are safe to log. Anything else is reduced to its type. */
const reason = (e: unknown) => (e instanceof Error && /^(Stayflexi|Razorpay|no )/.test(e.message) ? e.message : safeError(e));

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: Request) {
  if (bookingMode() === "off") return json({ error: "off" }, 404);
  if (limited(req, "search", 40)) return json({ error: "Too many searches. Please wait a few minutes." }, 429);
  const stay = parseStay(Object.fromEntries(new URL(req.url).searchParams));
  if (typeof stay === "string") return json({ error: stay }, 422);
  try {
    return json(await searchOffers(stay));
  } catch (e) {
    console.error(JSON.stringify({ scope: "booking", event: "search_failed", error: reason(e) }));
    return json({ error: "unavailable" }, 502);
  }
}
