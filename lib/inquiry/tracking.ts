/**
 * Client-side attribution capture for the Booking Inquiry form.
 *
 * Reads only what the browser already exposes to the page (URL, referrer,
 * navigator) — no fingerprinting, no third-party calls, no PII. UTM/click ids
 * are persisted to sessionStorage on first landing so attribution survives
 * internal navigation before the guest reaches the form.
 *
 * Server-side complements this with IP-derived geo + a salted IP hash; the raw
 * IP is never stored.
 */
import type { InquiryTracking } from "./types";

const SS_KEY = "hsv:attribution";
const SID_KEY = "hsv:sid";

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const;

function detect(ua: string): { device_type: string; browser: string; os: string } {
  const s = ua.toLowerCase();
  const device_type = /ipad|tablet/.test(s) ? "tablet" : /mobi|android|iphone/.test(s) ? "mobile" : "desktop";
  const browser =
    /edg\//.test(s) ? "Edge" : /opr\/|opera/.test(s) ? "Opera" :
    /chrome\//.test(s) && !/edg\//.test(s) ? "Chrome" :
    /safari/.test(s) && !/chrome/.test(s) ? "Safari" : /firefox/.test(s) ? "Firefox" : "Other";
  const os =
    /windows/.test(s) ? "Windows" : /android/.test(s) ? "Android" :
    /iphone|ipad|ios/.test(s) ? "iOS" : /mac os/.test(s) ? "macOS" :
    /linux/.test(s) ? "Linux" : "Other";
  return { device_type, browser, os };
}

/** Stable per-session id (not a cross-site identifier). */
function sessionId(): string {
  try {
    let id = sessionStorage.getItem(SID_KEY);
    if (!id) {
      id = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(SID_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

/**
 * Persist campaign params from the CURRENT url (first touch wins for the
 * session, so a later internal navigation can't wipe the original source).
 */
export function captureAttribution(): void {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const stored = JSON.parse(sessionStorage.getItem(SS_KEY) || "{}") as Record<string, string>;
    let changed = false;

    for (const k of UTM_KEYS) {
      const v = params.get(k);
      if (v && !stored[k]) { stored[k] = v.slice(0, 200); changed = true; }
    }
    if (!stored.landing_page) { stored.landing_page = window.location.href.slice(0, 500); changed = true; }
    if (!stored.referrer && document.referrer) { stored.referrer = document.referrer.slice(0, 500); changed = true; }

    if (changed) sessionStorage.setItem(SS_KEY, JSON.stringify(stored));
  } catch {
    /* storage blocked — attribution is best-effort, never fatal */
  }
}

/** Full tracking payload to send with the inquiry. */
export function getTracking(): InquiryTracking {
  if (typeof window === "undefined") return {};
  let stored: Record<string, string> = {};
  try {
    stored = JSON.parse(sessionStorage.getItem(SS_KEY) || "{}");
  } catch {
    /* ignore */
  }
  const ua = navigator.userAgent || "";
  const { device_type, browser, os } = detect(ua);

  return {
    landing_page: stored.landing_page || window.location.href,
    current_url: window.location.href,
    referrer: stored.referrer || document.referrer || undefined,
    utm_source: stored.utm_source,
    utm_medium: stored.utm_medium,
    utm_campaign: stored.utm_campaign,
    utm_term: stored.utm_term,
    utm_content: stored.utm_content,
    gclid: stored.gclid,
    fbclid: stored.fbclid,
    device_type,
    browser,
    os,
    language: navigator.language,
    session_id: sessionId(),
  };
}
