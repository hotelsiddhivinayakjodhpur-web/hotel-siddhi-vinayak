import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { bookingMode, keys } from "./settings";

/** Signed links: "b" opens a guest's booking, "r" lets the hotel approve a refund, "d" is a demo order. */
type Kind = "b" | "r" | "d";

const b64 = (s: string) => Buffer.from(s).toString("base64url");

/** The mode is signed in, so a demo link can never open anything real. */
function mac(payload: string): string {
  const mode = bookingMode();
  const secret = mode === "demo" ? "demo-links-carry-no-real-data" : keys.signing();
  if (!secret) throw new Error("no signing secret");
  return createHmac("sha256", secret).update(`${mode}.${payload}`).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function sign(kind: Kind, data: Record<string, unknown>, days = 400): string {
  const payload = b64(JSON.stringify({ ...data, k: kind, exp: Date.now() + days * 86_400_000 }));
  return `${payload}.${mac(payload)}`;
}

export function open<T>(kind: Kind, token: unknown): T | null {
  if (typeof token !== "string" || token.length > 4000) return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  try {
    if (!safeEqual(sig, mac(payload))) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.k === kind && data.exp > Date.now() ? (data as T) : null;
  } catch {
    return null;
  }
}
