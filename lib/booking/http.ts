import "server-only";
import { NextResponse } from "next/server";
import { MAX_NIGHTS, MAX_ROOMS } from "./settings";
import { addDays, isDate, nightsOf, todayIST } from "./rules";
import type { Stay } from "./stayflexi";

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

const hits = new Map<string, number[]>();
/** Simple per-visitor limit, kept per server instance. */
export function limited(req: Request, name: string, max: number, windowMs = 600_000): boolean {
  const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const key = `${name}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(key, recent);
  return recent.length > max;
}

export function parseStay(v: Record<string, unknown>): Stay | string {
  const { checkin, checkout } = v;
  const rooms = Number(v.rooms);
  const adults = Number(v.adults);
  if (!isDate(checkin) || !isDate(checkout)) return "Please choose your check-in and check-out dates.";
  if (checkin < todayIST()) return "Check-in cannot be in the past.";
  if (checkin > addDays(todayIST(), 365)) return "Please choose a check-in date within the next year.";
  const nights = nightsOf(checkin, checkout);
  if (nights < 1) return "Check-out must be after check-in.";
  if (nights > MAX_NIGHTS) return `For stays longer than ${MAX_NIGHTS} nights, please contact us.`;
  if (!Number.isInteger(rooms) || rooms < 1 || rooms > MAX_ROOMS) return `You can book 1 to ${MAX_ROOMS} rooms online.`;
  if (!Number.isInteger(adults) || adults < 1 || adults > 4) return "Please choose 1 to 4 adults per room.";
  return { checkin, checkout, rooms, adults };
}
