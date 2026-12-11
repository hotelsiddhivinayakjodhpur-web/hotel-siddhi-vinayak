import { BadgePercent } from "lucide-react";
import { DIRECT_OFFER } from "@/lib/config";

// Promo-code callout shown next to booking buttons. The code is applied in the
// Stayflexi booking engine at checkout.
export default function DirectOffer({ className = "" }: { className?: string }) {
  return (
    <p className={`inline-flex items-center gap-2 rounded-full bg-gold/15 px-4 py-1.5 text-sm font-medium text-gold-dark ${className}`}>
      <BadgePercent size={16} aria-hidden="true" />
      <span>
        Book direct: <strong>{DIRECT_OFFER.percent}% off</strong> with code{" "}
        <strong className="tracking-wider">{DIRECT_OFFER.code}</strong>
      </span>
    </p>
  );
}
