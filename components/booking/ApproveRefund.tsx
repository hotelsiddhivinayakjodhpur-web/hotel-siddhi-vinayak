"use client";
import { useState } from "react";

type Choice = "policy" | "full";

/** The hotel's approval buttons (Hindi, used by the owner and staff). */
export default function ApproveRefund({ token, due, full }: { token: string; due: string; full: string }) {
  const [choice, setChoice] = useState<Choice>("policy");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const amount = choice === "full" ? full : due;

  async function approve() {
    setBusy(true); setMessage(null);
    try {
      const res = await fetch("/api/booking/refund", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, choice }) });
      const data = await res.json();
      setMessage(res.ok ? { ok: true, text: `हो गया। Booking cancel है और refund ${amount} है।` } : { ok: false, text: data.error || "नहीं हुआ। Stayflexi और Razorpay में देखें।" });
    } catch {
      setMessage({ ok: false, text: "जवाब नहीं आया। दोबारा दबाने से पहले Stayflexi और Razorpay में देखें।" });
    }
    setBusy(false);
  }

  if (message?.ok) return <p role="status" className="text-lg font-semibold text-ink">{message.text}</p>;
  return (
    <div>
      <fieldset>
        <legend className="font-semibold text-ink">कितना refund देना है?</legend>
        {([["policy", `नियम के हिसाब से: ${due}`], ["full", `पूरा पैसा: ${full}`]] as [Choice, string][]).map(([k, label]) => (
          <label key={k} className="mt-3 flex items-center gap-3 text-ink">
            <input type="radio" name="choice" checked={choice === k} onChange={() => setChoice(k)} className="h-5 w-5 accent-indigo" />{label}
          </label>
        ))}
      </fieldset>
      {message && <p role="alert" className="mt-4 text-red-800">{message.text}</p>}
      <button type="button" onClick={approve} disabled={busy} className="btn-gold mt-6 rounded-full px-7 py-3.5 font-semibold disabled:opacity-70">
        {busy ? "हो रहा है" : `Booking cancel करें, ${amount} लौटाएँ`}
      </button>
    </div>
  );
}
