"use client";
import { useEffect } from "react";
import { GA_EVENTS, oncePerBooking, trackEvent } from "@/lib/analytics";

/** Report a real, paid booking once. The value is the full booking total. */
export default function TrackPurchase({ id, total, paid }: { id: string; total: number; paid: number }) {
  useEffect(() => {
    if (!oncePerBooking(id, "purchase")) return;
    const base = { transaction_id: id, booking_id: id, currency: "INR", source: "website" };
    trackEvent(GA_EVENTS.BOOKING_COMPLETED, { ...base, value: total });
    trackEvent(GA_EVENTS.PURCHASE, { ...base, value: total });
    trackEvent(GA_EVENTS.REVENUE_RECEIVED, { ...base, value: paid });
  }, [id, total, paid]);
  return null;
}
