import type { Order } from "@/lib/booking/razorpay";
import { inr, niceDate } from "@/lib/booking/rules";

export default function StayDetails({ order, paid }: { order: Order; paid: number }) {
  const n = order.notes;
  const total = Number(n.total);
  const rows: [string, string][] = [
    ["Booking number", n.bid!],
    ["Room", `${n.rooms} x ${n.room}`],
    ["Adults per room", n.adults!],
    ["Check-in", `${niceDate(n.checkin!)}, from 11:00 AM`],
    ["Check-out", `${niceDate(n.checkout!)}, by 11:00 AM`],
    ["Total with tax", inr(total)],
    ["Paid online", inr(paid)],
    ["Pay at check-in", inr(Math.max(0, total - paid))],
  ];
  return (
    <dl className="divide-y divide-ink/10 rounded-2xl bg-white px-5 sm:px-6">
      {rows.map(([k, v]) => (
        <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3.5">
          <dt className="text-ink/70">{k}</dt><dd className="font-semibold tabular-nums text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
