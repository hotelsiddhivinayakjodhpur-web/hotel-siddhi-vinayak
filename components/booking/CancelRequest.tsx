"use client";
import { useState } from "react";

export default function CancelRequest({ token, due }: { token: string; due: string }) {
  const [step, setStep] = useState<"idle" | "ask" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const [demo, setDemo] = useState("");

  async function send() {
    setStep("busy"); setError("");
    try {
      const res = await fetch("/api/booking/cancel-request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const data = await res.json();
      if (res.ok) { setDemo(data.demoApprove ?? ""); setStep("done"); return; }
      setError(data.error === "already" ? "This booking was already refunded." : "We could not send your request. Please call or WhatsApp us.");
    } catch {
      setError("We could not send your request. Please call or WhatsApp us.");
    }
    setStep("ask");
  }

  if (step === "done") return (
    <div role="status" className="text-ink/85">
      <p>We have your cancellation request. The hotel will confirm it and start your refund of {due}.</p>
      {demo && <p className="mt-3"><a href={demo} className="font-semibold underline underline-offset-4">Demo: see what the hotel sees</a></p>}
    </div>
  );
  if (step === "idle") return <button type="button" onClick={() => setStep("ask")} className="font-semibold text-ink underline underline-offset-4">Cancel this booking</button>;
  return (
    <div className="text-ink/85">
      <p>If you ask now, your refund is {due}. Do you want to cancel?</p>
      {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={send} disabled={step === "busy"} className="btn-gold rounded-full px-6 py-3 font-semibold disabled:opacity-70">{step === "busy" ? "Sending" : "Request cancellation"}</button>
        <button type="button" onClick={() => setStep("idle")} disabled={step === "busy"} className="btn-ghost-dark rounded-full px-6 py-3 font-semibold">Keep booking</button>
      </div>
    </div>
  );
}
