import type { ReactNode } from "react";

// Compact dark band, so the transparent site header stays readable above it.
export default function BookingHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="bg-ink pb-10 pt-32 text-sand lg:pt-40">
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <h1 className="font-serif text-4xl sm:text-5xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function TestBanner({ mode, sample }: { mode: string; sample?: boolean }) {
  if (mode === "live") return null;
  return (
    <p role="note" className="bg-gold-light px-5 py-3 text-center text-sm font-semibold text-ink">
      {mode === "demo"
        ? `Demo. No room is booked and no money is taken.${sample ? " Prices are samples." : ""}`
        : "Test. Rooms are really held in Stayflexi, but no real money is taken."}
    </p>
  );
}
