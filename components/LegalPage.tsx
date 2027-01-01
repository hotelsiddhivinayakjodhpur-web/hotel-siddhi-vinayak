import Link from "next/link";
import PageHero from "@/components/PageHero";
import { BreadcrumbSchema } from "@/components/Schema";
import { site, callLink, BUSINESS_NAME } from "@/lib/config";

export type LegalSection = { title: string; items: string[] };

export const legalLinks = [
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Cancellation & Refund Policy", href: "/refund-policy" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Hotel Policies", href: "/hotel-policies" },
];

// Shared layout for the terms, refund and privacy pages.
export default function LegalPage({ title, path, intro, updated, sections }: {
  title: string; path: string; intro: string; updated: string; sections: LegalSection[];
}) {
  return (
    <>
      <BreadcrumbSchema items={[{ name: "Home", path: "/" }, { name: title, path }]} />
      <PageHero title={title} image="/images/v2/property/corridor.webp" />
      <section className="bg-sand py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-6">
          <p className="text-sm text-ink/60">Last updated: {updated}</p>
          <p className="mt-4 text-lg leading-relaxed text-ink/80">{intro}</p>

          {sections.map((s) => (
            <div key={s.title} className="mt-10">
              <h2 className="font-serif text-2xl text-ink">{s.title}</h2>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 leading-relaxed text-ink/80 marker:text-gold-dark">
                {s.items.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          ))}

          <div className="mt-12 border-t border-ink/10 pt-8">
            <h2 className="font-serif text-2xl text-ink">Contact us</h2>
            <address className="mt-4 not-italic leading-relaxed text-ink/80">
              {site.name}, operated by {BUSINESS_NAME}<br />
              {site.address.street}, {site.address.locality}, {site.address.region} {site.address.postalCode}<br />
              Phone: <a href={callLink} className="underline underline-offset-4">{site.phone}</a><br />
              Email: <a href={`mailto:${site.email}`} className="break-all underline underline-offset-4">{site.email}</a>
            </address>
            <nav aria-label="Other policies" className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm">
              {legalLinks.filter((l) => l.href !== path).map((l) => (
                <Link key={l.href} href={l.href} className="underline underline-offset-4">{l.label}</Link>
              ))}
            </nav>
          </div>
        </div>
      </section>
    </>
  );
}
