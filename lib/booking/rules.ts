/** Pure date and money rules. All money is in paise. No imports, so it is easy to test. */

const DAY = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function isDate(s: unknown): s is string {
  if (typeof s !== "string" || !ISO.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}

/** Today's date in Jodhpur. */
export const todayIST = (now = Date.now()) => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);

export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

export const nightsOf = (checkin: string, checkout: string) =>
  Math.round((Date.parse(`${checkout}T00:00:00Z`) - Date.parse(`${checkin}T00:00:00Z`)) / DAY);

/** 2027-01-20 -> 20-01-2027 */
export const ddmmyyyy = (iso: string) => iso.split("-").reverse().join("-");

export const toPaise = (rupees: number) => Math.round(rupees * 100);

/** Amount to take online. An advance is rounded up to a whole rupee. */
export const payNow = (total: number, percent: number) =>
  percent >= 100 ? total : Math.min(total, Math.ceil((total * percent) / 100 / 100) * 100);

/** Hours from `at` until the check-in time in Jodhpur. */
export const hoursToCheckin = (checkin: string, time: string, at: number) =>
  (Date.parse(`${checkin}T${time}+05:30`) - at) / 3_600_000;

/** Advance and cancellation rules, set by the hotel on 1 Jan 2027. The check-in date picks the season. */
export type Policy = { advance: number; freeHours: number; freeText: string };
const REGULAR: Policy = { advance: 30, freeHours: 72, freeText: "72 hours" };
const DECEMBER: Policy = { advance: 50, freeHours: 15 * 24, freeText: "15 days" };
export const policyFor = (checkin: string): Policy => (checkin.slice(5, 7) === "12" ? DECEMBER : REGULAR);

/** Refund due: everything in the free period, afterwards everything above the advance. */
export const refundDue = (paid: number, advance: number, hoursLeft: number, freeHours: number) =>
  hoursLeft >= freeHours ? paid : Math.max(0, paid - advance);

/** The last moment to cancel free, such as "Sun, 17 Jan 2027, 11:00 AM". */
export const freeUntil = (checkin: string, freeHours: number) => `${niceDate(addDays(checkin, -freeHours / 24))}, 11:00 AM`;

export const inr = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const niceDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
