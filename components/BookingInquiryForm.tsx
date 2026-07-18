"use client";
/**
 * Booking Inquiry — 5-step lead capture form.
 *
 * This is a LEAD form, not a booking engine. It never queries availability and
 * never blocks a submission: any number of rooms, guests or nights is accepted
 * and the Reservation Team verifies manually. The Stayflexi booking engine is
 * untouched and continues to serve real-time reservations elsewhere on the site.
 *
 * Only 7 fields are required (name, mobile, check-in, check-out, rooms, adults,
 * consent). Everything else is optional so a guest can send an inquiry in
 * seconds. Progress is auto-saved locally so a refresh never loses their work.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { GA_EVENTS, trackEvent, pageCtx } from "@/lib/analytics";
import { captureAttribution, getTracking } from "@/lib/inquiry/tracking";
import {
  ACCESSIBILITY_OPTIONS, ADULT_COUNTS, BOOKING_CATEGORIES, BUDGET_RANGES, CHILD_COUNTS,
  CONTACT_METHODS, CONTACT_TIMES, EXTRA_REQUIREMENTS, HOW_FOUND_US, MEAL_PLANS,
  PARKING_OPTIONS, ROOM_COUNTS, ROOM_PREFERENCES, SPECIAL_OCCASIONS, TRANSPORTATION,
  nightsBetween, totalGuests,
} from "@/lib/inquiry/types";

const DRAFT_KEY = "hsv:inquiry-draft";
const STEPS = ["Personal Details", "Stay Details", "Room Requirements", "Special Requirements", "Review & Submit"] as const;

type Form = {
  full_name: string; mobile: string; whatsapp: string; email: string;
  city: string; state: string; country: string; pin_code: string;
  checkin: string; checkout: string; flexible_dates: boolean;
  arrival_time: string; preferred_checkin_time: string; preferred_checkout_time: string;
  rooms: number; adults: number; children: number; child_ages: string; senior_citizens: number;
  booking_category: string; room_preference: string[]; meal_plan: string;
  transportation: string[]; special_occasion: string;
  gst_required: boolean; company_name: string; gst_number: string;
  parking: string[]; accessibility: string[]; extra_requirements: string[]; budget_range: string;
  preferred_contact_method: string; preferred_contact_time: string; how_found_us: string;
  message: string; consent: boolean;
};

const EMPTY: Form = {
  full_name: "", mobile: "", whatsapp: "", email: "",
  city: "", state: "", country: "India", pin_code: "",
  checkin: "", checkout: "", flexible_dates: false,
  arrival_time: "", preferred_checkin_time: "", preferred_checkout_time: "",
  rooms: 1, adults: 2, children: 0, child_ages: "", senior_citizens: 0,
  booking_category: "", room_preference: [], meal_plan: "",
  transportation: [], special_occasion: "",
  gst_required: false, company_name: "", gst_number: "",
  parking: [], accessibility: [], extra_requirements: [], budget_range: "",
  preferred_contact_method: "", preferred_contact_time: "", how_found_us: "",
  message: "", consent: false,
};

// ── Shared field styling (dark + gold) ──
const FIELD =
  "w-full rounded-lg border border-gold/25 bg-ink/40 px-4 py-3 text-sand placeholder-sand/35 outline-none transition " +
  "focus:border-gold focus:ring-2 focus:ring-gold/40 disabled:opacity-50";
const LABEL = "block text-xs font-medium uppercase tracking-wider text-sand/60 mb-1.5";

function Field({ id, label, required, error, hint, children }: {
  id: string; label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}{required && <span className="text-gold ml-0.5" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-sand/40">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-[11px] font-medium text-red-300">{error}</p>}
    </div>
  );
}

/** Accessible multi-select chip group (checkbox semantics preserved). */
function ChipGroup({ legend, options, selected, onToggle, name }: {
  legend: string; options: readonly string[]; selected: string[]; onToggle: (v: string) => void; name: string;
}) {
  return (
    <fieldset>
      <legend className={LABEL}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const on = selected.includes(opt);
          return (
            <label
              key={opt}
              className={`cursor-pointer select-none rounded-full border px-3.5 py-2 text-[13px] transition ${
                on ? "border-gold bg-gold/20 text-gold font-medium" : "border-gold/20 bg-ink/30 text-sand/70 hover:border-gold/50"
              }`}
            >
              <input
                type="checkbox" name={name} value={opt} checked={on}
                onChange={() => onToggle(opt)} className="sr-only"
              />
              {opt}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function BookingInquiryForm() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [result, setResult] = useState<{ leadId?: string | null; message?: string } | null>(null);
  const [challenge, setChallenge] = useState<{ question: string; token: string } | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState("");
  const honeypot = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();

  const set = useCallback(<K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => (e[k as string] ? { ...e, [k]: "" } : e));
  }, []);

  const toggle = useCallback((k: keyof Form, v: string) => {
    setForm((f) => {
      const cur = f[k] as string[];
      return { ...f, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] };
    });
  }, []);

  // Restore draft + capture attribution once.
  useEffect(() => {
    captureAttribution();
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) setForm((f) => ({ ...f, ...JSON.parse(saved), consent: false }));
    } catch { /* ignore */ }
  }, []);

  // Auto-save draft (consent deliberately never persisted — must be re-affirmed).
  useEffect(() => {
    if (status === "done") return;
    const t = setTimeout(() => {
      try {
        const { consent: _c, ...rest } = form;
        localStorage.setItem(DRAFT_KEY, JSON.stringify(rest));
      } catch { /* quota / private mode — non-fatal */ }
    }, 400);
    return () => clearTimeout(t);
  }, [form, status]);

  // Move focus to the step heading on change (screen-reader + keyboard users).
  useEffect(() => { headingRef.current?.focus(); }, [step]);

  const nights = useMemo(() => nightsBetween(form.checkin, form.checkout), [form.checkin, form.checkout]);
  const guests = useMemo(
    () => totalGuests(form.adults, form.children, form.senior_citizens),
    [form.adults, form.children, form.senior_citizens],
  );

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  /** Validate only the mandatory fields owned by a given step. */
  const validateStep = useCallback((s: number): boolean => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (form.full_name.trim().length < 2) e.full_name = "Please enter your full name.";
      if (form.mobile.replace(/[^\d]/g, "").length < 10) e.mobile = "Please enter a valid mobile number.";
      if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Please check this email address.";
    }
    if (s === 1) {
      if (!form.checkin) e.checkin = "Please choose a check-in date.";
      if (!form.checkout) e.checkout = "Please choose a check-out date.";
      if (form.checkin && form.checkout && nightsBetween(form.checkin, form.checkout) < 1) {
        e.checkout = "Check-out must be after check-in.";
      }
    }
    if (s === 2) {
      if (!form.rooms || form.rooms < 1) e.rooms = "Please select the number of rooms.";
      if (!form.adults || form.adults < 1) e.adults = "Please select the number of adults.";
    }
    if (s === 4 && !form.consent) e.consent = "Please confirm the declaration to continue.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [form]);

  const next = () => { if (validateStep(step)) setStep((s) => Math.min(STEPS.length - 1, s + 1)); };
  const prev = () => setStep((s) => Math.max(0, s - 1));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep(4)) return;
    // Re-check every gated step so a skipped required field can't slip through.
    for (const s of [0, 1, 2]) {
      if (!validateStep(s)) { setStep(s); return; }
    }
    setStatus("sending");

    const payload = {
      ...form,
      tracking: getTracking(),
      company_website: honeypot.current?.value || "",
      ...(challenge ? { challenge_token: challenge.token, challenge_answer: challengeAnswer } : {}),
    };

    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 429 && data?.requiresChallenge) {
        setChallenge(data.challenge);
        setStatus("idle");
        setErrors({ challenge: "Please answer the quick security question and submit again." });
        return;
      }
      if (res.status === 422 && data?.errors) {
        setErrors(data.errors);
        setStatus("idle");
        const first = Object.keys(data.errors)[0];
        if (["full_name", "mobile"].includes(first)) setStep(0);
        else if (["checkin", "checkout"].includes(first)) setStep(1);
        else if (["rooms", "adults"].includes(first)) setStep(2);
        return;
      }
      if (!data?.ok) { setStatus("error"); return; }

      // ── GA4: reuse the existing shared taxonomy (analytics layer untouched) ──
      const lead = data.lead || {};
      const ctx = pageCtx();
      const params = {
        lead_id: data.leadId ?? undefined,
        lead_source: "booking_inquiry_form",
        rooms_requested: form.rooms,
        adults: form.adults,
        children: form.children,
        total_guests: guests,
        booking_category: form.booking_category || undefined,
        room_preference: form.room_preference.join(",") || undefined,
        stay_nights: nights,
        estimated_budget: form.budget_range || undefined,
        transportation: form.transportation.join(",") || undefined,
        special_event: form.special_occasion || undefined,
        estimated_revenue: lead.estimated_revenue,
        inquiry_priority: lead.inquiry_priority,
        lead_score: lead.lead_score,
        form_name: "booking-inquiry",
        page_location: ctx.page_location,
      };
      trackEvent(GA_EVENTS.GENERATE_LEAD, params);
      trackEvent(GA_EVENTS.CONTACT_FORM_SUBMIT, params);
      window.fbq?.("track", "Lead", { content_name: "booking-inquiry", value: lead.estimated_revenue, currency: "INR" });

      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      setResult({ leadId: data.leadId });
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  // ── Success ──
  if (status === "done") {
    return (
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-gold/30 bg-ink/60 p-8 text-center sm:p-12"
        role="status" aria-live="polite"
      >
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gold/20 text-gold">
          <Check size={32} />
        </div>
        <h3 className="font-serif text-2xl text-gold sm:text-3xl">Thank you.</h3>
        <p className="mx-auto mt-3 max-w-md text-sand/80 leading-relaxed">
          Your Booking Inquiry has been received successfully. Our Reservation Team will contact you
          shortly through Phone or WhatsApp.
        </p>
        {result?.leadId && (
          <p className="mt-5 inline-block rounded-full border border-gold/40 px-5 py-2 text-sm text-sand">
            Your Inquiry ID: <strong className="text-gold">{result.leadId}</strong>
          </p>
        )}
        <p className="mt-6 text-xs text-sand/45">
          Please note this is an inquiry, not a confirmed reservation.
        </p>
      </motion.div>
    );
  }

  const stepError = (k: string) => errors[k];
  const aria = (k: string) => ({
    "aria-invalid": Boolean(errors[k]) || undefined,
    "aria-describedby": errors[k] ? `${k}-error` : undefined,
  });

  return (
    <form onSubmit={submit} noValidate className="rounded-2xl border border-gold/20 bg-ink/50 p-5 sm:p-8">
      {/* Honeypot — hidden from humans and assistive tech; bots fill it. */}
      <input
        ref={honeypot} type="text" name="company_website" tabIndex={-1} autoComplete="off"
        aria-hidden="true" className="absolute h-0 w-0 overflow-hidden opacity-0" defaultValue=""
      />

      {/* Progress */}
      <ol className="mb-7 flex items-center gap-1.5" aria-label="Form progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <div
              className={`h-1.5 rounded-full transition-colors ${i <= step ? "bg-gold" : "bg-sand/15"}`}
              aria-hidden="true"
            />
            <span className={`mt-2 hidden text-[10px] uppercase tracking-wider sm:block ${i === step ? "text-gold" : "text-sand/40"}`}>
              {label}
            </span>
          </li>
        ))}
      </ol>

      <h3 ref={headingRef} tabIndex={-1} className="font-serif text-xl text-sand outline-none sm:text-2xl">
        <span className="text-gold/70 text-sm font-sans tracking-wider">STEP {step + 1} / {STEPS.length}</span>
        <span className="mt-1 block">{STEPS[step]}</span>
      </h3>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={reduce ? false : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -14 }}
          transition={{ duration: 0.22 }}
          className="mt-6 grid gap-5"
        >
          {/* ── STEP 1 — Personal ── */}
          {step === 0 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="full_name" label="Full Name" required error={stepError("full_name")}>
                  <input id="full_name" name="name" autoComplete="name" className={FIELD}
                    placeholder="Your name" value={form.full_name}
                    onChange={(e) => set("full_name", e.target.value)} {...aria("full_name")} />
                </Field>
                <Field id="mobile" label="Mobile Number" required error={stepError("mobile")}>
                  <input id="mobile" name="tel" type="tel" inputMode="tel" autoComplete="tel" className={FIELD}
                    placeholder="+91 …" value={form.mobile}
                    onChange={(e) => set("mobile", e.target.value)} {...aria("mobile")} />
                </Field>
                <Field id="whatsapp" label="WhatsApp Number" hint="If different from mobile">
                  <input id="whatsapp" type="tel" inputMode="tel" className={FIELD}
                    placeholder="Optional" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
                </Field>
                <Field id="email" label="Email" error={stepError("email")} hint="We'll send a confirmation copy">
                  <input id="email" type="email" inputMode="email" autoComplete="email" className={FIELD}
                    placeholder="you@example.com" value={form.email}
                    onChange={(e) => set("email", e.target.value)} {...aria("email")} />
                </Field>
                <Field id="city" label="City">
                  <input id="city" autoComplete="address-level2" className={FIELD} placeholder="Optional"
                    value={form.city} onChange={(e) => set("city", e.target.value)} />
                </Field>
                <Field id="state" label="State">
                  <input id="state" autoComplete="address-level1" className={FIELD} placeholder="Optional"
                    value={form.state} onChange={(e) => set("state", e.target.value)} />
                </Field>
                <Field id="country" label="Country">
                  <input id="country" autoComplete="country-name" className={FIELD}
                    value={form.country} onChange={(e) => set("country", e.target.value)} />
                </Field>
                <Field id="pin_code" label="PIN Code">
                  <input id="pin_code" inputMode="numeric" autoComplete="postal-code" className={FIELD}
                    placeholder="Optional" value={form.pin_code} onChange={(e) => set("pin_code", e.target.value)} />
                </Field>
              </div>
            </>
          )}

          {/* ── STEP 2 — Stay ── */}
          {step === 1 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="checkin" label="Check-in Date" required error={stepError("checkin")}>
                  <input id="checkin" type="date" min={today} className={FIELD} value={form.checkin}
                    onChange={(e) => set("checkin", e.target.value)} {...aria("checkin")} />
                </Field>
                <Field id="checkout" label="Check-out Date" required error={stepError("checkout")}>
                  <input id="checkout" type="date" min={form.checkin || today} className={FIELD} value={form.checkout}
                    onChange={(e) => set("checkout", e.target.value)} {...aria("checkout")} />
                </Field>
              </div>

              <div className="rounded-xl border border-gold/25 bg-gold/10 px-4 py-3 text-sm text-sand" aria-live="polite">
                <strong className="text-gold">{nights || "—"}</strong> night{nights === 1 ? "" : "s"} selected
              </div>

              <label className="flex cursor-pointer items-center gap-3 text-sm text-sand/80">
                <input type="checkbox" checked={form.flexible_dates}
                  onChange={(e) => set("flexible_dates", e.target.checked)}
                  className="h-5 w-5 rounded border-gold/40 bg-ink/40 text-gold focus:ring-gold" />
                My dates are flexible
              </label>

              <div className="grid gap-5 sm:grid-cols-3">
                <Field id="arrival_time" label="Arrival Time">
                  <input id="arrival_time" type="time" className={FIELD} value={form.arrival_time}
                    onChange={(e) => set("arrival_time", e.target.value)} />
                </Field>
                <Field id="preferred_checkin_time" label="Preferred Check-in">
                  <input id="preferred_checkin_time" type="time" className={FIELD} value={form.preferred_checkin_time}
                    onChange={(e) => set("preferred_checkin_time", e.target.value)} />
                </Field>
                <Field id="preferred_checkout_time" label="Preferred Check-out">
                  <input id="preferred_checkout_time" type="time" className={FIELD} value={form.preferred_checkout_time}
                    onChange={(e) => set("preferred_checkout_time", e.target.value)} />
                </Field>
              </div>
            </>
          )}

          {/* ── STEP 3 — Rooms & guests ── */}
          {step === 2 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="rooms" label="Rooms Required" required error={stepError("rooms")}>
                  <select id="rooms" className={FIELD} value={form.rooms}
                    onChange={(e) => set("rooms", Number(e.target.value))} {...aria("rooms")}>
                    {ROOM_COUNTS.map((n) => <option key={n} value={n}>{n} Room{n > 1 ? "s" : ""}</option>)}
                  </select>
                </Field>
                <Field id="booking_category" label="Booking Category">
                  <select id="booking_category" className={FIELD} value={form.booking_category}
                    onChange={(e) => set("booking_category", e.target.value)}>
                    <option value="">Select…</option>
                    {BOOKING_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <Field id="adults" label="Adults" required error={stepError("adults")}>
                  <select id="adults" className={FIELD} value={form.adults}
                    onChange={(e) => set("adults", Number(e.target.value))} {...aria("adults")}>
                    {ADULT_COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
                <Field id="children" label="Children">
                  <select id="children" className={FIELD} value={form.children}
                    onChange={(e) => set("children", Number(e.target.value))}>
                    {CHILD_COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
                <Field id="senior_citizens" label="Senior Citizens">
                  <select id="senior_citizens" className={FIELD} value={form.senior_citizens}
                    onChange={(e) => set("senior_citizens", Number(e.target.value))}>
                    {CHILD_COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
              </div>

              {form.children > 0 && (
                <Field id="child_ages" label="Child Age(s)" hint="e.g. 4, 9">
                  <input id="child_ages" className={FIELD} placeholder="Ages of children"
                    value={form.child_ages} onChange={(e) => set("child_ages", e.target.value)} />
                </Field>
              )}

              <div className="rounded-xl border border-gold/25 bg-gold/10 px-4 py-3 text-sm text-sand" aria-live="polite">
                Total Guests: <strong className="text-gold">{guests}</strong>
              </div>

              <ChipGroup legend="Room Preference" name="room_preference" options={ROOM_PREFERENCES}
                selected={form.room_preference} onToggle={(v) => toggle("room_preference", v)} />

              <Field id="meal_plan" label="Meal Plan">
                <select id="meal_plan" className={FIELD} value={form.meal_plan}
                  onChange={(e) => set("meal_plan", e.target.value)}>
                  <option value="">Select…</option>
                  {MEAL_PLANS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </Field>
            </>
          )}

          {/* ── STEP 4 — Special requirements ── */}
          {step === 3 && (
            <>
              <ChipGroup legend="Transportation" name="transportation" options={TRANSPORTATION}
                selected={form.transportation} onToggle={(v) => toggle("transportation", v)} />

              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="special_occasion" label="Special Occasion">
                  <select id="special_occasion" className={FIELD} value={form.special_occasion}
                    onChange={(e) => set("special_occasion", e.target.value)}>
                    <option value="">Select…</option>
                    {SPECIAL_OCCASIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </Field>
                <Field id="budget_range" label="Expected Budget" hint="Per room, per night">
                  <select id="budget_range" className={FIELD} value={form.budget_range}
                    onChange={(e) => set("budget_range", e.target.value)}>
                    <option value="">Select…</option>
                    {BUDGET_RANGES.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </Field>
              </div>

              <ChipGroup legend="Parking" name="parking" options={PARKING_OPTIONS}
                selected={form.parking} onToggle={(v) => toggle("parking", v)} />
              <ChipGroup legend="Accessibility" name="accessibility" options={ACCESSIBILITY_OPTIONS}
                selected={form.accessibility} onToggle={(v) => toggle("accessibility", v)} />
              <ChipGroup legend="Extra Requirements" name="extra_requirements" options={EXTRA_REQUIREMENTS}
                selected={form.extra_requirements} onToggle={(v) => toggle("extra_requirements", v)} />

              <label className="flex cursor-pointer items-center gap-3 text-sm text-sand/80">
                <input type="checkbox" checked={form.gst_required}
                  onChange={(e) => set("gst_required", e.target.checked)}
                  className="h-5 w-5 rounded border-gold/40 bg-ink/40 text-gold focus:ring-gold" />
                GST Invoice Required
              </label>

              {form.gst_required && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="company_name" label="Company Name">
                    <input id="company_name" className={FIELD} value={form.company_name}
                      onChange={(e) => set("company_name", e.target.value)} />
                  </Field>
                  <Field id="gst_number" label="GST Number">
                    <input id="gst_number" className={FIELD} value={form.gst_number}
                      onChange={(e) => set("gst_number", e.target.value)} />
                  </Field>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-3">
                <Field id="preferred_contact_method" label="Preferred Contact">
                  <select id="preferred_contact_method" className={FIELD} value={form.preferred_contact_method}
                    onChange={(e) => set("preferred_contact_method", e.target.value)}>
                    <option value="">Select…</option>
                    {CONTACT_METHODS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field id="preferred_contact_time" label="Best Time">
                  <select id="preferred_contact_time" className={FIELD} value={form.preferred_contact_time}
                    onChange={(e) => set("preferred_contact_time", e.target.value)}>
                    <option value="">Select…</option>
                    {CONTACT_TIMES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field id="how_found_us" label="How Did You Find Us">
                  <select id="how_found_us" className={FIELD} value={form.how_found_us}
                    onChange={(e) => set("how_found_us", e.target.value)}>
                    <option value="">Select…</option>
                    {HOW_FOUND_US.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </Field>
              </div>

              <Field id="message" label="Message">
                <textarea
                  id="message" rows={6} className={FIELD} value={form.message}
                  onChange={(e) => set("message", e.target.value)}
                  placeholder={"Please tell us your complete requirements.\n\n• Group Booking\n• Wedding Guests\n• Railway Pickup\n• Extra Mattress\n• Birthday Decoration\n• GST Invoice\n• Meal Requirement\n• Parking\n• Corporate Stay\n• Long Stay\n• Any other request"}
                />
              </Field>
            </>
          )}

          {/* ── STEP 5 — Review & submit ── */}
          {step === 4 && (
            <>
              <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-gold/20 bg-ink/40 p-5 sm:grid-cols-2">
                {[
                  ["Name", form.full_name], ["Mobile", form.mobile],
                  ["Email", form.email || "—"], ["City", form.city || "—"],
                  ["Check-in", form.checkin || "—"], ["Check-out", form.checkout || "—"],
                  ["Nights", String(nights)], ["Rooms", String(form.rooms)],
                  ["Adults", String(form.adults)], ["Children", String(form.children)],
                  ["Total Guests", String(guests)], ["Category", form.booking_category || "—"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-gold/10 pb-2">
                    <dt className="text-xs uppercase tracking-wider text-sand/50">{k}</dt>
                    <dd className="text-sm font-medium text-sand text-right">{v}</dd>
                  </div>
                ))}
              </dl>

              {/* Customer notice */}
              <div className="rounded-xl border-l-2 border-gold bg-gold/10 p-5 text-sm leading-relaxed text-sand/85">
                <p className="mb-2 font-semibold uppercase tracking-wider text-gold text-xs">Important</p>
                <ul className="space-y-1.5">
                  <li>• This is only a Booking Inquiry.</li>
                  <li>• Submission <strong>does not</strong> confirm a reservation.</li>
                  <li>• Our Reservation Team will verify availability.</li>
                  <li>• Quotations depend on room availability.</li>
                  <li>• Group Bookings may require advance payment.</li>
                  <li>• Special requests are subject to availability.</li>
                  <li>• We usually respond within 15–30 minutes during business hours.</li>
                </ul>
              </div>

              {challenge && (
                <Field id="challenge" label={`Security check — ${challenge.question}`} required error={stepError("challenge")}>
                  <input id="challenge" inputMode="numeric" className={FIELD} value={challengeAnswer}
                    onChange={(e) => setChallengeAnswer(e.target.value)} placeholder="Your answer" />
                </Field>
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gold/25 bg-ink/40 p-4 text-sm text-sand/85">
                <input
                  type="checkbox" checked={form.consent} onChange={(e) => set("consent", e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-gold/40 bg-ink/40 text-gold focus:ring-gold"
                  {...aria("consent")}
                />
                <span>
                  I confirm that the above information is correct. I understand this is only a booking
                  inquiry and not a confirmed reservation.
                  {errors.consent && <span role="alert" id="consent-error" className="mt-1 block text-red-300">{errors.consent}</span>}
                </span>
              </label>

              {status === "error" && (
                <p role="alert" className="rounded-lg border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-200">
                  Something went wrong sending your inquiry. Please try again, or call us directly — we don&apos;t want to lose your request.
                </p>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="mt-8 flex items-center justify-between gap-3 border-t border-gold/15 pt-6">
        <button
          type="button" onClick={prev} disabled={step === 0}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 px-5 py-3 text-sm font-medium text-sand transition hover:border-gold disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft size={17} /> Previous
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button" onClick={next}
            className="btn-gold inline-flex items-center gap-1.5 rounded-full px-7 py-3 text-sm font-semibold"
          >
            Next <ChevronRight size={17} />
          </button>
        ) : (
          <button
            type="submit" disabled={status === "sending"}
            className="btn-gold inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
          >
            {status === "sending"
              ? <><Loader2 size={17} className="animate-spin" /> Sending…</>
              : <><Sparkles size={17} /> Submit Booking Inquiry</>}
          </button>
        )}
      </div>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] text-sand/40">
        <ShieldCheck size={13} /> Your details are sent securely and used only to prepare your quotation.
      </p>
    </form>
  );
}
