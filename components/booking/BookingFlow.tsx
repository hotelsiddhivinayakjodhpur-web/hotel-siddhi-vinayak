"use client";
import { useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { callLink, site, stayflexiLink, whatsappLink } from "@/lib/config";
import { GA_EVENTS, trackEvent } from "@/lib/analytics";
import { addDays, freeUntil, hoursToCheckin, inr, niceDate, nightsOf, payNow, policyFor } from "@/lib/booking/rules";
import type { Blocked, Offer, Search, Stay } from "@/lib/booking/stayflexi";
import BookingHeader, { TestBanner } from "./BookingHeader";

type Option = "advance" | "full";
type Props = {
  mode: string; today: string; start: { checkin: string; checkout: string }; maxRooms: number;
  checkInTime: string; photos: { name: string; image: string; bed: string; size: string }[];
};
type Result = Search & { stay: Stay };
type Guest = { firstName: string; lastName: string; email: string; phone: string; requests: string };
type CheckoutReply = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Checkout = { open: () => void };

const FIELD = "w-full rounded-lg border border-ink/25 bg-white px-3.5 py-3 text-base text-ink outline-none focus:border-indigo focus:ring-2 focus:ring-indigo/30";
const LABEL = "mb-1.5 block text-sm font-semibold text-ink";
const LINK = "font-semibold underline underline-offset-4";

const PLANS: Record<string, string> = { EP: "Room only", CP: "Breakfast included", MAP: "Breakfast and dinner included", AP: "All meals included" };
/** Explain a meal-plan code. Any other name from Stayflexi is shown as it is. */
const planLabel = (name: string) => {
  const code = name.toUpperCase().match(/\b(MAP|EP|CP|AP)\b/)?.[1];
  return (code && PLANS[code]) || name || "Standard rate";
};
const kind = (n: string) => ["family", "triple", "super", "deluxe"].find((k) => n.toLowerCase().includes(k));
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

let checkoutScript: Promise<void> | null = null;
function loadCheckout(): Promise<void> {
  checkoutScript ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => { checkoutScript = null; reject(new Error("checkout")); };
    document.head.appendChild(s);
  });
  return checkoutScript;
}

function Help() {
  return (
    <span>
      <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={LINK}>WhatsApp us</a>, call{" "}
      <a href={callLink} className={`${LINK} whitespace-nowrap`}>{site.phone}</a>, or use our{" "}
      <a href={stayflexiLink} target="_blank" rel="noopener noreferrer" className={LINK}>other booking page</a>.
    </span>
  );
}

/** A room that cannot be booked for these dates: greyed out, with no button to press. */
function BlockedRoom({ room, asked, photo }: { room: Blocked; asked: number; photo?: Props["photos"][number] }) {
  const label = room.reason === "sold_out" ? "Sold out" : room.reason === "too_few" ? `Only ${plural(room.available, "room")} left` : `Fits ${plural(room.sleeps, "adult")}`;
  const why = {
    sold_out: "This room is fully booked for your dates.",
    too_few: `You asked for ${plural(asked, "room")}. Choose fewer rooms to book this one.`,
    too_small: "Choose fewer adults per room to book this one.",
  }[room.reason];
  return (
    <li className="cursor-not-allowed overflow-hidden rounded-2xl border border-ink/10 bg-ink/5 md:grid md:grid-cols-[280px_1fr]">
      {photo && (
        <div className="relative aspect-[16/7] md:aspect-auto md:min-h-36">
          <Image src={photo.image} alt={photo.name} fill sizes="(min-width:768px) 280px, 100vw" className="object-cover opacity-50 grayscale" />
        </div>
      )}
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h3 className="font-serif text-2xl text-ink/70">{room.roomName}</h3>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${room.reason === "sold_out" ? "bg-red-800 text-white" : "bg-ink/15 text-ink"}`}>{label}</span>
        </div>
        <p className="mt-2 text-ink/75">{why}</p>
      </div>
    </li>
  );
}

export default function BookingFlow({ mode, today, start, maxRooms, checkInTime, photos }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<Stay>({ ...start, rooms: 1, adults: 2 });
  const [result, setResult] = useState<Result | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [busy, setBusy] = useState<"" | "search" | "check" | "pay" | "confirm">("");
  const [error, setError] = useState("");
  const [down, setDown] = useState(false);
  const [checking, setChecking] = useState("");
  const [guest, setGuest] = useState<Guest>({ firstName: "", lastName: "", email: "", phone: "", requests: "" });
  const [option, setOption] = useState<Option>("advance");
  const [consent, setConsent] = useState(false);
  const [bad, setBad] = useState<Record<string, string>>({});
  const trap = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const setDates = (checkin: string, checkout: string) =>
    setForm((f) => ({ ...f, checkin, checkout: checkout > checkin ? checkout : addDays(checkin, 1) }));
  const show = () => requestAnimationFrame(() => resultsRef.current?.focus());

  async function search(e?: FormEvent) {
    e?.preventDefault();
    setBusy("search"); setError(""); setDown(false); setOffer(null);
    try {
      const q = new URLSearchParams(Object.entries(form).map(([k, v]) => [k, String(v)]));
      const res = await fetch(`/api/booking/search?${q}`);
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        if (data.error && data.error !== "unavailable" && data.error !== "off") setError(data.error);
        else setDown(true);
      } else {
        setResult({ stay: form, offers: data.offers, blocked: data.blocked, sample: data.sample });
        show();
      }
    } catch {
      setResult(null); setDown(true);
    }
    setBusy("");
  }

  const soldOut = (stay: Stay, now: Search, roomName: string) => {
    setOffer(null);
    setResult({ stay, offers: now.offers, blocked: now.blocked, sample: now.sample });
    const typed = Object.values(guest).some(Boolean) ? " Your details are saved, so you will not need to type them again." : "";
    setError(`${roomName} was just booked by someone else. ${now.offers.length ? "Please choose another room below." : "Please try other dates."}${typed}`);
    show();
  };

  /** Ask Stayflexi again before opening the form, so nobody fills it in for a room that is gone. */
  async function select(o: Offer) {
    if (!result || busy) return;
    const stay = result.stay;
    setBusy("check"); setChecking(`${o.roomTypeId}:${o.ratePlanId}`); setError(""); setDown(false);
    try {
      const res = await fetch(`/api/booking/search?${new URLSearchParams(Object.entries(stay).map(([k, v]) => [k, String(v)]))}`);
      const data = await res.json();
      if (!res.ok) {
        if (data.error && data.error !== "unavailable" && data.error !== "off") setError(data.error);
        else setDown(true);
      } else {
        const fresh = (data as Search).offers.find((x) => x.roomTypeId === o.roomTypeId && x.ratePlanId === o.ratePlanId);
        if (!fresh) soldOut(stay, data, o.roomName);
        else {
          setResult({ stay, offers: data.offers, blocked: data.blocked, sample: data.sample });
          setOffer(fresh);
          if (fresh.total !== o.total) setError(`The price has changed to ${inr(fresh.total)}. Please check it and continue if you agree.`);
          show();
        }
      }
    } catch {
      setDown(true);
    }
    setBusy(""); setChecking("");
  }

  async function finish(body: Record<string, string>) {
    setBusy("confirm");
    // The payment is made, so keep asking for a while before sending the guest on.
    for (let i = 0; i < 3; i++) {
      try {
        const res = await fetch("/api/booking/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (res.status === 503) throw new Error("retry");
        const data = await res.json();
        if (data.token) { router.push(`/booking/confirmed?t=${encodeURIComponent(data.token)}`); return; }
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    setBusy("");
    setError("We could not show your confirmation. If money was deducted, please do not pay again. Call or WhatsApp us and we will check it.");
  }

  async function pay(e: FormEvent) {
    e.preventDefault();
    if (!offer || !result) return;
    setBusy("pay"); setError(""); setDown(false); setBad({});
    try {
      const res = await fetch("/api/booking/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...result.stay, roomTypeId: offer.roomTypeId, ratePlanId: offer.ratePlanId, total: offer.total, option,
          guest: { ...guest, consent }, website: trap.current?.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBusy("");
        if (data.errors) {
          setBad(data.errors);
          document.getElementById(Object.keys(data.errors)[0])?.focus();
        } else if (data.error === "price_changed") {
          setOffer(data.offer);
          setError(`The price has changed to ${inr(data.offer.total)}. Please check it and continue if you agree.`);
        } else if (data.error === "sold_out") {
          soldOut(result.stay, data, offer.roomName);
        } else if (data.error && data.error !== "unavailable" && data.error !== "off") setError(data.error);
        else setDown(true);
        return;
      }
      if (mode === "live") trackEvent(GA_EVENTS.BOOKING_STARTED, { booking_source: "booking_page", value: offer.total / 100, currency: "INR" });
      if (!data.keyId) { await finish({ orderId: data.orderId }); return; }

      await loadCheckout();
      const Razorpay = (window as unknown as { Razorpay: new (o: object) => Checkout }).Razorpay;
      new Razorpay({
        key: data.keyId, order_id: data.orderId, amount: data.amount, currency: "INR",
        name: site.name, description: `${offer.roomName}, ${niceDate(result.stay.checkin)}`, image: "/images/brand/sv-logo.png",
        prefill: data.prefill, theme: { color: "#261668" }, timeout: 600,
        handler: (r: CheckoutReply) => finish({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
        modal: { ondismiss: () => { setBusy(""); setError("The payment was not completed, so the room is not booked. You can try again."); } },
      }).open();
    } catch {
      setBusy(""); setDown(true);
    }
  }

  const groups = result ? [...new Set(result.offers.map((o) => o.roomTypeId))].map((id) => result.offers.filter((o) => o.roomTypeId === id)) : [];
  const blocked = result?.blocked ?? [];
  const nights = result ? nightsOf(result.stay.checkin, result.stay.checkout) : 0;
  const policy = policyFor(result?.stay.checkin ?? form.checkin);
  const canCancelFree = !!result && hoursToCheckin(result.stay.checkin, checkInTime, Date.now()) >= policy.freeHours;
  const advance = offer ? payNow(offer.total, policy.advance) : 0;
  const due = offer ? (option === "full" ? offer.total : advance) : 0;
  const cancelNote = canCancelFree
    ? `Free cancellation until ${freeUntil(result!.stay.checkin, policy.freeHours)}.`
    : `These dates are less than ${policy.freeText} away, so the ${policy.advance}% advance is not refundable.`;

  const field = (name: keyof Guest, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={name} className={LABEL}>{label}</label>
      <input id={name} name={name} value={guest[name]} onChange={(e) => setGuest({ ...guest, [name]: e.target.value })}
        aria-invalid={!!bad[name]} aria-describedby={bad[name] ? `${name}-error` : undefined} className={`${FIELD} ${bad[name] ? "border-red-700" : ""}`} {...props} />
      {bad[name] && <p id={`${name}-error`} className="mt-1.5 text-sm text-red-800">{bad[name]}</p>}
    </div>
  );

  return (
    <div className="bg-sand">
      <BookingHeader title="Book your stay">
        <form onSubmit={search} className="mt-8 grid grid-cols-2 gap-3 rounded-2xl bg-sand p-4 text-ink sm:p-5 lg:grid-cols-[1fr_1fr_auto_auto_auto] lg:items-end">
          <div className="min-w-0">
            <label htmlFor="checkin" className={LABEL}>Check-in</label>
            <input id="checkin" type="date" required min={today} value={form.checkin} onChange={(e) => e.target.value && setDates(e.target.value, form.checkout)} className={`${FIELD} min-w-0`} />
          </div>
          <div className="min-w-0">
            <label htmlFor="checkout" className={LABEL}>Check-out</label>
            <input id="checkout" type="date" required min={addDays(form.checkin, 1)} value={form.checkout} onChange={(e) => e.target.value && setDates(form.checkin, e.target.value)} className={`${FIELD} min-w-0`} />
          </div>
          <div>
            <label htmlFor="rooms" className={LABEL}>Rooms</label>
            <select id="rooms" value={form.rooms} onChange={(e) => setForm({ ...form, rooms: Number(e.target.value) })} className={FIELD}>
              {Array.from({ length: maxRooms }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="adults" className={LABEL}>Adults per room</label>
            <select id="adults" value={form.adults} onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })} className={FIELD}>
              {[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <button type="submit" disabled={!!busy} className="btn-gold col-span-2 flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 font-semibold disabled:opacity-70 lg:col-span-1">
            {busy === "search" && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
            {busy === "search" ? "Checking" : "Show rooms"}
          </button>
        </form>
        <p className="mt-4 text-sm text-sand/80">
          Travelling with children? <a href={whatsappLink("Hi! I would like to book a room with children. Dates and ages:")} target="_blank" rel="noopener noreferrer" className={LINK}>WhatsApp us their ages</a> for the right room and price.
        </p>
      </BookingHeader>
      <TestBanner mode={mode} sample={result?.sample} />

      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
        <div aria-live="polite">
          {error && <p className="mb-8 rounded-lg border border-red-800/40 bg-white px-4 py-3 text-red-900">{error}</p>}
          {down && <p className="mb-8 rounded-lg border border-ink/20 bg-white px-4 py-3 text-ink">Online booking is not responding right now, and no money was taken. To book, <Help /></p>}
        </div>

        {!result && !error && !down && (
          <p className="max-w-xl text-lg text-ink/80">Choose your dates to see available rooms and the full price with tax.</p>
        )}

        {result && !offer && (
          <div ref={resultsRef} tabIndex={-1} className="outline-none">
            <h2 className="font-serif text-3xl text-ink">{groups.length ? "Available rooms" : "No rooms free for these dates"}</h2>
            <p className="mt-2 text-ink/75">{niceDate(result.stay.checkin)} to {niceDate(result.stay.checkout)}, {plural(nights, "night")}, {plural(result.stay.rooms, "room")}, {plural(result.stay.adults, "adult")} per room</p>
            {!!groups.length && <p className="mt-2 font-semibold text-ink">{cancelNote}</p>}
            {!groups.length && <p className="mt-4 max-w-xl text-ink/80">Try other dates, fewer rooms or fewer adults per room. For help, <Help /></p>}
            <ul className="mt-8 space-y-6">
              {groups.map((g) => {
                const photo = photos.find((p) => kind(p.name) === kind(g[0].roomName));
                return (
                  <li key={g[0].roomTypeId} className="overflow-hidden rounded-2xl bg-white md:grid md:grid-cols-[280px_1fr]">
                    {photo && (
                      <div className="relative aspect-[16/10] md:aspect-auto md:min-h-full">
                        <Image src={photo.image} alt={photo.name} fill sizes="(min-width:768px) 280px, 100vw" className="object-cover" />
                      </div>
                    )}
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                        <h3 className="font-serif text-2xl text-ink">{g[0].roomName}</h3>
                        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${g[0].available <= 3 ? "bg-gold-light text-ink" : "bg-emerald-100 text-emerald-900"}`}>
                          {g[0].available <= 3 ? `Only ${plural(g[0].available, "room")} left` : "Available"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink/70">
                        {photo && `${photo.bed}, ${photo.size}`}
                      </p>
                      <ul className="mt-3 divide-y divide-ink/10">
                        {g.map((o) => (
                          <li key={o.ratePlanId} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
                            <div>
                              <p className="font-semibold text-ink">{planLabel(o.planName)}</p>
                              {o.promo && <p className="mt-0.5 text-sm text-ink/75">Direct booking discount applied</p>}
                            </div>
                            <div className="flex flex-1 items-center justify-between gap-5 sm:flex-none">
                              <p className="text-ink">
                                <span className="text-xl font-bold tabular-nums">{inr(o.total)}</span>
                                <span className="block text-sm text-ink/70">Total with tax</span>
                              </p>
                              <button type="button" aria-label={`Select ${o.roomName}, ${planLabel(o.planName)}, ${inr(o.total)}`} onClick={() => select(o)} disabled={!!busy} className="btn-gold min-w-28 rounded-full px-6 py-3 font-semibold disabled:opacity-70">
                                {checking === `${o.roomTypeId}:${o.ratePlanId}` ? "Checking" : "Select"}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
              {blocked.map((b) => <BlockedRoom key={b.roomTypeId} room={b} asked={result.stay.rooms} photo={photos.find((p) => kind(p.name) === kind(b.roomName))} />)}
            </ul>
          </div>
        )}

        {result && offer && (
          <form onSubmit={pay} noValidate className="grid gap-10 lg:grid-cols-[1fr_340px]">
            <div ref={resultsRef} tabIndex={-1} className="outline-none">
              <button type="button" onClick={() => { setOffer(null); setError(""); }} disabled={!!busy} className={`${LINK} text-ink`}>Back to rooms</button>
              <h2 className="mt-5 font-serif text-3xl text-ink">Guest details</h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {field("firstName", "First name", { autoComplete: "given-name" })}
                {field("lastName", "Last name", { autoComplete: "family-name" })}
                {field("phone", "Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel" })}
                {field("email", "Email for your confirmation", { type: "email", autoComplete: "email" })}
              </div>
              <div className="mt-5">
                <label htmlFor="requests" className={LABEL}>Requests (optional)</label>
                <textarea id="requests" rows={3} maxLength={500} value={guest.requests} onChange={(e) => setGuest({ ...guest, requests: e.target.value })} className={FIELD} />
              </div>
              <div aria-hidden="true" className="absolute -left-[9999px]"><input ref={trap} name="website" tabIndex={-1} autoComplete="off" /></div>

              <fieldset className="mt-9">
                <legend className="font-serif text-2xl text-ink">How much to pay now</legend>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {(["advance", "full"] as Option[]).map((k) => {
                    const now = k === "full" ? offer.total : advance;
                    return (
                      <label key={k} className={`flex cursor-pointer gap-3 rounded-xl border bg-white p-4 text-ink ${option === k ? "border-indigo ring-1 ring-indigo" : "border-ink/20"}`}>
                        <input type="radio" name="option" checked={option === k} onChange={() => setOption(k)} className="mt-1 h-4 w-4 shrink-0 accent-indigo" />
                        <span>
                          <span className="font-semibold">{k === "full" ? "Full amount" : `${policy.advance}% advance`}: {inr(now)}</span>
                          <span className="block text-sm text-ink/75">{now < offer.total ? `Pay ${inr(offer.total - now)} at check-in` : "Nothing more to pay for the room"}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className={`mt-6 rounded-xl border p-4 text-ink ${canCancelFree ? "border-ink/15 bg-white" : "border-gold-dark bg-gold-light"}`}>
                <p className="font-semibold">{cancelNote}</p>
                <p className="mt-1 text-sm text-ink/80">
                  {canCancelFree ? `If you cancel later or do not arrive, the ${policy.advance}% advance (${inr(advance)}) is not refunded.` : `If you cancel or do not arrive, ${inr(advance)} is kept.`}
                  {option === "full" && " Anything you paid above that is refunded."}
                </p>
              </div>

              <label className="mt-8 flex gap-3 text-ink/85">
                <input id="consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-describedby={bad.consent ? "consent-error" : undefined} className="mt-1 h-5 w-5 shrink-0 accent-indigo" />
                <span>
                  I accept the <Link href="/terms" target="_blank" className={LINK}>terms</Link>, <Link href="/refund-policy" target="_blank" className={LINK}>cancellation policy</Link> and <Link href="/hotel-policies" target="_blank" className={LINK}>hotel policies</Link>. Every guest will carry a valid government photo ID.
                </span>
              </label>
              {bad.consent && <p id="consent-error" className="mt-1.5 text-sm text-red-800">{bad.consent}</p>}
            </div>

            <aside aria-label="Your booking" className="h-fit rounded-2xl bg-white p-6 lg:sticky lg:top-28">
              <h2 className="font-serif text-2xl text-ink">{offer.roomName}</h2>
              <p className="mt-1 text-ink/75">{planLabel(offer.planName)}</p>
              <p className="mt-4 text-sm leading-relaxed text-ink/80">
                {niceDate(result.stay.checkin)}, from 11:00 AM<br />to {niceDate(result.stay.checkout)}, by 11:00 AM<br />
                {plural(nights, "night")}, {plural(result.stay.rooms, "room")}, {plural(result.stay.adults, "adult")} per room
              </p>
              <dl className="mt-5 space-y-2 border-t border-ink/10 pt-5 tabular-nums text-ink">
                <div className="flex justify-between"><dt>Room</dt><dd>{inr(offer.original)}</dd></div>
                {offer.promo && <div className="flex justify-between"><dt>Direct discount</dt><dd>-{inr(offer.original - offer.price)}</dd></div>}
                <div className="flex justify-between"><dt>Tax</dt><dd>{inr(offer.tax)}</dd></div>
                <div className="flex justify-between border-t border-ink/10 pt-2 font-bold"><dt>Total</dt><dd>{inr(offer.total)}</dd></div>
              </dl>
              <button type="submit" disabled={!!busy} className="btn-gold mt-6 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 font-semibold disabled:opacity-70">
                {busy && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
                {busy === "confirm" ? "Confirming your booking" : busy === "pay" ? "Holding your room" : `Pay ${inr(due)}`}
              </button>
              <p className="mt-4 text-sm text-ink/75">UPI, cards and net banking, processed by Razorpay.</p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
