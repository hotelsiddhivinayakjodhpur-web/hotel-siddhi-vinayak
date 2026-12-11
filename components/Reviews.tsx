import { Star } from "lucide-react";
import Reveal from "@/components/Reveal";
import { site } from "@/lib/config";
import { reviews } from "@/lib/data";

// Real Google reviews only (lib/data.ts). The aggregate shown is the live GBP
// rating — never rounded up or hidden.
const googleReviewsUrl = site.social.google || "https://www.google.com/maps/search/?api=1&query=Hotel+Siddhi+Vinayak+Jodhpur";

export default function Reviews() {
  const shown = reviews.slice(0, 3);
  return (
    <section className="bg-ink py-24 text-sand sm:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow text-gold-light">Guest reviews</p>
            <h2 className="mt-5 font-serif text-4xl sm:text-5xl">What guests say after they stay</h2>
          </div>
          <div className="flex items-center gap-5 lg:col-span-5 lg:justify-end">
            <span className="font-serif text-6xl">{site.rating.value}</span>
            <div>
              <div className="flex gap-0.5" aria-label={`${site.rating.value} out of 5`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={16} className={i < Math.floor(site.rating.value) ? "fill-gold-rich text-gold-rich" : "text-sand/30"} />
                ))}
              </div>
              <p className="mt-1 text-sm text-sand/65">{site.rating.count}+ reviews on Google</p>
            </div>
          </div>
        </div>

        {shown.length > 0 && (
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-sand/10 md:grid-cols-3">
            {shown.map((r, i) => (
              <Reveal key={r.author} delay={i * 0.08} className="bg-ink">
                <figure className="flex h-full flex-col p-8">
                  <blockquote className="flex-1 font-serif text-xl leading-snug text-sand/90">“{r.text}”</blockquote>
                  <figcaption className="mt-8 text-sm text-sand/55">{r.author}{r.source ? ` · ${r.source}` : ""}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        )}

        <a href={googleReviewsUrl} target="_blank" rel="noopener noreferrer" className="btn-outline-lux mt-10 inline-flex items-center rounded-full px-6 py-3 text-sm font-semibold">
          Read all reviews on Google
        </a>
      </div>
    </section>
  );
}
