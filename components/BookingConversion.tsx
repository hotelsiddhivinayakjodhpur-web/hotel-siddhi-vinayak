"use client";
import { useEffect } from "react";
import { GA_EVENTS, trackEvent, oncePerBooking, toAmount } from "@/lib/analytics";

/**
 * Stayflexi → GA4 booking-conversion layer.
 *
 *   Stayflexi → booking_started → booking_completed → GA4 → Google Ads → revenue → ROAS
 *
 * STATUS: Stayflexi is currently NOT configured to call back into this site
 * (the engine opens on bookingengine.stayflexi.com and does not postMessage or
 * redirect back with booking params). This layer is therefore **inert** — it
 * listens, but emits nothing until a REAL signal arrives. It never fabricates a
 * booking, a confirmation or revenue.
 *
 * To activate, Stayflexi must do ONE of:
 *   (a) postMessage({ type:'booking_completed', booking_id, amount, currency })
 *       from a *.stayflexi.com origin (if the engine is ever embedded), or
 *   (b) redirect back to any page on this site with:
 *       ?booking_status=success&booking_id=<id>&amount=<number>&currency=INR
 *
 * Revenue is only reported when a real, finite, positive amount is supplied, and
 * each booking id is counted at most once per session (refresh-safe).
 */
export default function BookingConversion() {
  useEffect(() => {
    // ── (a) postMessage channel (origin allow-listed) ──
    const onMessage = (e: MessageEvent) => {
      let host = "";
      try {
        host = new URL(e.origin).hostname;
      } catch {
        return;
      }
      if (!/(^|\.)stayflexi\.com$/i.test(host)) return; // ignore every other origin

      const d = e.data as Record<string, unknown> | null;
      if (!d || typeof d !== "object") return;
      const type = String(d.type ?? "");
      const bookingId = d.booking_id ? String(d.booking_id) : "";
      const amount = toAmount(d.amount);
      const currency = String(d.currency ?? "INR");

      if (type === GA_EVENTS.BOOKING_STARTED) {
        trackEvent(GA_EVENTS.BOOKING_STARTED, { source: "stayflexi", transaction_id: bookingId || undefined });
        return;
      }
      if (!bookingId) return; // no real id ⇒ no macro conversion

      if (type === GA_EVENTS.BOOKING_COMPLETED && oncePerBooking(bookingId, "completed")) {
        const revenue = amount !== undefined ? { value: amount, currency } : {};
        trackEvent(GA_EVENTS.BOOKING_COMPLETED, {
          source: "stayflexi",
          transaction_id: bookingId,
          booking_id: bookingId,
          ...revenue,
        });
        // GA4 standard ecommerce purchase — the event Google Ads imports for revenue.
        if (oncePerBooking(bookingId, "purchase")) {
          trackEvent(GA_EVENTS.PURCHASE, { source: "stayflexi", transaction_id: bookingId, booking_id: bookingId, ...revenue });
        }
        if (amount !== undefined && oncePerBooking(bookingId, "revenue")) {
          trackEvent(GA_EVENTS.REVENUE_RECEIVED, { source: "stayflexi", transaction_id: bookingId, value: amount, currency });
        }
      }
      if (type === GA_EVENTS.BOOKING_CONFIRMED && oncePerBooking(bookingId, "confirmed")) {
        trackEvent(GA_EVENTS.BOOKING_CONFIRMED, { source: "stayflexi", transaction_id: bookingId });
      }
    };
    window.addEventListener("message", onMessage);

    // ── (b) return-URL channel ──
    try {
      const p = new URLSearchParams(window.location.search);
      const status = (p.get("booking_status") || "").toLowerCase();
      const bookingId = p.get("booking_id") || "";
      const amount = toAmount(p.get("amount"));
      const currency = p.get("currency") || "INR";

      if (status === "success" && bookingId && oncePerBooking(bookingId, "completed")) {
        const revenue = amount !== undefined ? { value: amount, currency } : {};
        trackEvent(GA_EVENTS.BOOKING_COMPLETED, {
          source: "stayflexi_return_url",
          transaction_id: bookingId,
          booking_id: bookingId,
          ...revenue,
        });
        if (oncePerBooking(bookingId, "purchase")) {
          trackEvent(GA_EVENTS.PURCHASE, {
            source: "stayflexi_return_url",
            transaction_id: bookingId,
            booking_id: bookingId,
            ...revenue,
          });
        }
        if (amount !== undefined && oncePerBooking(bookingId, "revenue")) {
          trackEvent(GA_EVENTS.REVENUE_RECEIVED, {
            source: "stayflexi_return_url",
            transaction_id: bookingId,
            value: amount,
            currency,
          });
        }
      }
    } catch {
      /* malformed URL — ignore, never guess a booking */
    }

    return () => window.removeEventListener("message", onMessage);
  }, []);

  return null;
}
