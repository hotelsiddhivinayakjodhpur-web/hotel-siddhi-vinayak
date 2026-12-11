import LandingPage, { landingMetadata } from "@/components/LandingPage";
import { landingBySlug } from "@/lib/landing";

const l = landingBySlug("hotel-near-jodhpur-railway-station")!;

export const metadata = landingMetadata(l);

export default function Page() {
  return <LandingPage l={l} />;
}
