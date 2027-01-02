import "server-only";
import { site } from "@/lib/config";
import { HOTEL_INBOX, esc, row, section, send, shell } from "@/lib/inquiry/email";
import { bookingMode, CHECK_IN_TIME } from "./settings";
import { freeUntil, hoursToCheckin, inr, niceDate, refundDue } from "./rules";
import type { Order, Payment } from "./razorpay";
import { sign } from "./token";

/** Absolute site address: the preview's own address on a preview. */
const base = () => (process.env.VERCEL_ENV === "production" ? site.url : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const guestLink = (orderId: string) => `${base()}/booking/confirmed?t=${sign("b", { o: orderId })}`;

const button = (href: string, label: string) =>
  `<tr><td style="padding:20px 22px 26px;text-align:center;"><a href="${esc(href)}" style="display:inline-block;background:#261668;color:#fff;font-weight:700;font-size:14px;padding:13px 24px;border-radius:999px;text-decoration:none;">${esc(label)}</a></td></tr>`;
const text = (t: string) => `<tr><td style="padding:24px 22px 4px;font-size:15px;line-height:1.6;color:#1A1410;">${esc(t)}</td></tr>`;

/** The cancellation rule as it stood when the guest booked. */
export const cancelText = (n: Order["notes"], bookedAt: number) => {
  const free = Number(n.freeHours);
  return hoursToCheckin(n.checkin!, CHECK_IN_TIME, bookedAt) >= free
    ? `Free until ${freeUntil(n.checkin!, free)}. After that, ${inr(Number(n.advance))} is not refunded.`
    : `The advance of ${inr(Number(n.advance))} is not refundable.`;
};

const stayRows = (o: Order, paid: number) => {
  const n = o.notes;
  const total = Number(n.total);
  return section("Booking", [
    row("Booking number", esc(n.bid)),
    row("Room", esc(`${n.rooms} x ${n.room}${n.plan ? ` (${n.plan})` : ""}`)),
    row("Adults per room", esc(n.adults)),
    row("Check-in", esc(`${niceDate(n.checkin!)}, 11:00 AM`)),
    row("Check-out", esc(`${niceDate(n.checkout!)}, 11:00 AM`)),
    row("Total with tax", esc(inr(total))),
    row("Paid online", esc(inr(paid))),
    row("Balance at check-in", esc(inr(Math.max(0, total - paid)))),
    row("Cancellation", esc(cancelText(n, o.created_at * 1000))),
  ].join(""));
};

/** Email the hotel. The log line stays even if the email fails; it has no guest details. */
export async function alertHotel(subject: string, message: string, order?: Order, link?: { href: string; label: string }) {
  const mode = bookingMode();
  console.error(JSON.stringify({ scope: "booking", event: "alert", mode, subject, bookingId: order?.notes.bid, orderId: order?.id }));
  if (mode === "demo") return;
  const html = shell(subject, message, text(message) + (order ? stayRows(order, order.amount) : "") + (link ? button(link.href, link.label) : ""));
  const r = await send(HOTEL_INBOX, `${mode === "test" ? "[TEST] " : ""}${subject}`, html);
  if (!r.ok) console.error(JSON.stringify({ scope: "booking", event: "alert_email_failed", error: r.error }));
}

export async function sendConfirmation(order: Order, payment: Payment) {
  const n = order.notes;
  await alertHotel(`New website booking ${n.bid}`, "A guest booked and paid on the website. Guest details are in Stayflexi.", order);
  if (bookingMode() === "demo" || !payment.email) return;
  const html = shell("Booking confirmed", `Booking ${n.bid} is confirmed`,
    text("Your booking is confirmed. Please carry a valid government photo ID for every guest. A PAN card is not accepted.") +
    stayRows(order, payment.amount) + button(guestLink(order.id), "View or cancel booking"));
  const r = await send(payment.email, `Booking confirmed: ${site.name}, ${niceDate(n.checkin!)}`, html, HOTEL_INBOX);
  if (!r.ok) console.error(JSON.stringify({ scope: "booking", event: "guest_email_failed", bookingId: n.bid, error: r.error }));
}

/** What the policy gives back if the guest cancels at `at`. */
export const policyRefund = (order: Order, paid: number, at = Date.now()) =>
  refundDue(paid, Number(order.notes.advance), hoursToCheckin(order.notes.checkin!, CHECK_IN_TIME, at), Number(order.notes.freeHours));

/** The refund amount is fixed when the request arrives, and nothing moves until the hotel approves. */
export async function askRefundApproval(order: Order, payment: Pick<Payment, "id" | "amount">, why: "guest" | "staff") {
  const due = policyRefund(order, payment.amount);
  const t = sign("r", { o: order.id, p: payment.id, due }, 60);
  const href = `${base()}/booking/refund?t=${t}`;
  const message = why === "guest"
    ? `The guest asked to cancel. Refund under the policy: ${inr(due)}. Nothing is cancelled or refunded until you approve.`
    : `This booking is cancelled in Stayflexi but the guest's payment has not been refunded. Refund under the policy, counted from now: ${inr(due)}. If it was cancelled earlier, check whether a full refund is due.`;
  await alertHotel(`Refund approval needed: ${order.notes.bid}`, message, order, { href, label: "Review and approve" });
  return href;
}
