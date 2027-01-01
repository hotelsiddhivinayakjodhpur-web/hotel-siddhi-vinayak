import { randomBytes } from "node:crypto";
import { PAY_OPTIONS, bookingMode, keys, razorpayActive, type PayOption } from "@/lib/booking/settings";
import { json, limited, parseStay } from "@/lib/booking/http";
import { payNow, policyFor } from "@/lib/booking/rules";
import { holdRooms, safeError, searchOffers, type Guest, type Search } from "@/lib/booking/stayflexi";
import { SRC, createOrder, demoOrder, type Notes } from "@/lib/booking/razorpay";

/** Our own messages are safe to log. Anything else is reduced to its type. */
const reason = (e: unknown) => (e instanceof Error && /^(Stayflexi|Razorpay|no )/.test(e.message) ? e.message : safeError(e));

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function parseGuest(v: Record<string, unknown>): Guest | Record<string, string> {
  const errors: Record<string, string> = {};
  const firstName = clean(v.firstName, 60);
  const lastName = clean(v.lastName, 60);
  const email = clean(v.email, 120);
  const raw = clean(v.phone, 20);
  const digits = raw.replace(/\D/g, "");
  const local = digits.replace(/^(0|91)(?=\d{10}$)/, "");
  const indian = /^[6-9]\d{9}$/.test(local) && (!raw.startsWith("+") || raw.startsWith("+91"));
  const foreign = raw.startsWith("+") && !raw.startsWith("+91") && digits.length >= 8 && digits.length <= 15;
  if (firstName.length < 2) errors.firstName = "Enter your first name.";
  if (!lastName) errors.lastName = "Enter your last name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "Enter a valid email address.";
  if (!indian && !foreign) errors.phone = "Enter a 10-digit mobile number, or start with + and your country code.";
  if (v.consent !== true) errors.consent = "Please accept the terms to continue.";
  if (Object.keys(errors).length) return errors;
  return { firstName, lastName, email, phone: indian ? `+91${local}` : `+${digits}`, requests: clean(v.requests, 500) };
}

/** Price again on the server, hold the rooms, then open a Razorpay order for that price. */
export async function POST(req: Request) {
  const mode = bookingMode();
  if (mode === "off") return json({ error: "off" }, 404);
  if (limited(req, "create", 6)) return json({ error: "Too many attempts. Please wait a few minutes or call us." }, 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.website) return json({ error: "unavailable" }, 400); // hidden field, only bots fill it

  const stay = parseStay(body);
  if (typeof stay === "string") return json({ error: stay }, 422);
  const guest = parseGuest((body.guest ?? {}) as Record<string, unknown>);
  if (!("phone" in guest && "requests" in guest)) return json({ errors: guest }, 422);
  const option = body.option as PayOption;
  if (!PAY_OPTIONS.includes(option)) return json({ error: "Please choose how much to pay now." }, 422);

  try {
    const pick = (s: Search) => s.offers.find((o) => o.roomTypeId === body.roomTypeId && o.ratePlanId === body.ratePlanId);
    const found = await searchOffers(stay);
    const offer = pick(found);
    if (!offer) return json({ error: "sold_out", ...found }, 409);
    if (offer.total !== body.total) return json({ error: "price_changed", offer }, 409);

    let bid = `DEMO_${randomBytes(4).toString("hex").toUpperCase()}`;
    if (mode !== "demo") {
      try {
        bid = await holdRooms(stay, offer, guest as Guest);
      } catch (e) {
        // Another guest may have taken the last room in this same second.
        const now = await searchOffers(stay);
        if (pick(now)) throw e;
        return json({ error: "sold_out", ...now }, 409);
      }
    }
    const policy = policyFor(stay.checkin);
    const advance = payNow(offer.total, policy.advance);
    const amount = option === "full" ? offer.total : advance;
    const notes: Notes = {
      src: SRC, mode, bid, checkin: stay.checkin, checkout: stay.checkout, room: offer.roomName.slice(0, 100), plan: offer.planName.slice(0, 100),
      rooms: String(stay.rooms), adults: String(stay.adults), total: String(offer.total),
      advance: String(advance), freeHours: String(policy.freeHours),
    };
    const real = razorpayActive();
    const order = real ? await createOrder(amount, notes) : demoOrder(amount, notes);
    return json({
      orderId: order.id, amount, keyId: real ? keys.razorpayId() : null,
      prefill: { name: `${guest.firstName} ${guest.lastName}`, email: guest.email, contact: guest.phone },
    });
  } catch (e) {
    console.error(JSON.stringify({ scope: "booking", event: "create_failed", error: reason(e) }));
    return json({ error: "unavailable" }, 502);
  }
}
