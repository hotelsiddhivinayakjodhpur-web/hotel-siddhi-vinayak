import "server-only";
import { createHmac } from "node:crypto";
import { keys } from "./settings";
import { open, safeEqual, sign } from "./token";

const API = "https://api.razorpay.com/v1";

/** What we need to remember about a booking, kept on the Razorpay order. No guest details. */
export type Notes = {
  src: string; mode: string; bid: string; checkin: string; checkout: string; room: string; plan: string;
  rooms: string; adults: string; total: string;
  /** The advance in paise and the free-cancellation hours, as agreed when booking. */
  advance: string; freeHours: string;
};
export type Order = { id: string; amount: number; currency: string; status: string; created_at: number; notes: Partial<Notes> };
export type Payment = {
  id: string; order_id: string; amount: number; currency: string; status: string; method: string;
  amount_refunded: number; created_at: number; email?: string;
};

/** The same Razorpay account also takes Stayflexi's own payments. Only touch orders with this mark. */
export const SRC = "hsv-website";

async function api<T>(path: string, init: { body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init.body ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keys.razorpayId()}:${keys.razorpaySecret()}`).toString("base64")}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Razorpay ${res.status}: ${String(body?.error?.description ?? "").slice(0, 160)}`);
  return body as T;
}

const id = (s: string) => encodeURIComponent(s);

export const createOrder = (amount: number, notes: Notes) =>
  api<Order>("/orders", {
    body: {
      amount, currency: "INR", receipt: notes.bid.slice(0, 40), notes,
      // Money is taken only after Stayflexi confirms. Left alone, it goes back.
      payment: { capture: "manual", capture_options: { manual_expiry_period: 180, refund_speed: "normal" } },
    },
  });

/** Demo without Razorpay keys: the "order" is a signed note, and nothing is charged. */
export const demoOrder = (amount: number, notes: Notes): Order => {
  const o = { amount, currency: "INR", status: "paid", created_at: Math.floor(Date.now() / 1000), notes };
  return { id: `demo_${sign("d", o)}`, ...o };
};

export async function getOrder(ref: string): Promise<Order | null> {
  if (ref.startsWith("demo_")) {
    const o = open<Omit<Order, "id">>("d", ref.slice(5));
    return o && { ...o, id: ref };
  }
  return api<Order>(`/orders/${id(ref)}`);
}
export const getPayment = (p: string) => api<Payment>(`/payments/${id(p)}`);
export const orderPayments = async (o: string) =>
  o.startsWith("demo_") ? [] : (await api<{ items: Payment[] }>(`/orders/${id(o)}/payments`)).items;
export const listOrders = async (from: number, to: number, skip: number) =>
  (await api<{ items: Order[] }>(`/orders?from=${from}&to=${to}&count=100&skip=${skip}`)).items;
export const capture = (p: Payment) =>
  api<Payment>(`/payments/${id(p.id)}/capture`, { body: { amount: p.amount, currency: p.currency } });

/** The idempotency key makes a repeated press or retry return the same refund. */
export const refund = (paymentId: string, amount: number, reason: "cancel" | "unconfirmed") =>
  api<{ id: string }>(`/payments/${id(paymentId)}/refund`, {
    body: { amount, speed: "normal", notes: { src: SRC, reason } },
    headers: { "X-Refund-Idempotency": `${reason}-${paymentId}` },
  });

const hmac = (secret: string, text: string) => createHmac("sha256", secret).update(text).digest("hex");

export const checkoutSignatureOk = (orderId: string, paymentId: string, signature: string) =>
  !!keys.razorpaySecret() && safeEqual(hmac(keys.razorpaySecret(), `${orderId}|${paymentId}`), signature);
/** Razorpay's own record: a good payment exists and belongs to this order. Unknown ids are a plain no; an outage throws. */
export async function paidOrderMatches(orderId: string, paymentId: string): Promise<boolean> {
  if (!/^order_\w+$/.test(orderId) || !/^pay_\w+$/.test(paymentId)) return false;
  try {
    const p = await getPayment(paymentId);
    return p.order_id === orderId && (p.status === "authorized" || p.status === "captured");
  } catch (e) {
    if (/^Razorpay 4(00|04)/.test(String((e as Error).message))) return false;
    throw e;
  }
}
export const webhookSignatureOk = (raw: string, signature: string) =>
  !!keys.webhookSecret() && safeEqual(hmac(keys.webhookSecret(), raw), signature);
