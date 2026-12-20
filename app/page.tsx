import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, MessageCircle, Phone, Star } from "lucide-react";
import Reveal from "@/components/Reveal";
import InquiryForm from "@/components/InquiryForm";
import MapEmbed from "@/components/MapEmbed";
import Reviews from "@/components/Reviews";
import { HotelSchema } from "@/components/Schema";
import { site, whatsappLink, callLink, bookingLink } from "@/lib/config";
import { rooms } from "@/lib/data";
import { attractionsData } from "@/lib/attractions";
import { v2, roomCover } from "@/lib/photos";

const facts = [
  { k: "350 m", v: "to Jodhpur Railway Station" },
  { k: "24 × 7", v: "front desk & check-in help" },
  { k: `${site.rating.value}★`, v: `${site.rating.count}+ Google reviews` },
  { k: "Free", v: "Wi-Fi & in-house parking" },
];

const reasons = [
  { n: "01", t: "Walk from the train", d: "Jodhpur Junction is about 350 m away — a five-minute walk or a two-minute auto ride. Late arrivals are welcome; the desk is open all night." },
  { n: "02", t: "Clean, air-conditioned rooms", d: "Twenty rooms across four categories, each with AC, hot water, Wi-Fi, a TV and daily housekeeping." },
  { n: "03", t: "Rooftop with a fort view", d: "Eat on the terrace with Mehrangarh Fort on the skyline — lit up gold after dark." },
  { n: "04", t: "Families feel at home", d: "Triple and four-bed rooms, vegetarian food, room service and a team that knows Jodhpur." },
];

const distances = [
  { place: "Jodhpur Railway Station", d: "350 m · 5 min walk" },
  { place: "Clock Tower & Sardar Market", d: "≈ 3 km · 12 min" },
  { place: "Mehrangarh Fort", d: "≈ 4 km · 15 min" },
  { place: "Jodhpur Airport", d: "≈ 5 km · 20 min" },
  { place: "Umaid Bhawan Palace", d: "≈ 6 km · 20 min" },
];

const directBenefits = [
  { t: "10% off with code VINAYAK10", d: "Book direct on our website and enter code VINAYAK10 at checkout. No OTA commission is added." },
  { t: "Instant confirmation", d: "Live rates and rooms from our booking engine, with secure payment." },
  { t: "Talk to the hotel", d: "Early check-in, extra bed or a station pickup — just WhatsApp the front desk." },
];

export default function Home() {
  return (
    <>
      <HotelSchema />

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-ink">
        <Image
          src={v2.heroNight.src}
          alt={v2.heroNight.alt}
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          quality={70}
          className="object-cover object-[60%_50%]"
        />
        <div className="absolute inset-0 hero-overlay-home" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-10 pt-36 sm:pb-14">
          <p className="eyebrow text-gold-light">Hotel Siddhi Vinayak · Jodhpur, Rajasthan</p>
          <h1 className="mt-5 max-w-3xl font-serif text-[2.6rem] leading-[1.02] text-sand sm:text-6xl lg:text-[5.2rem]">
            Your calm base in Jodhpur, 350 m from the railway station
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-sand/80 sm:text-lg">
            Twenty clean, air-conditioned rooms, a 24-hour front desk and a rooftop with Mehrangarh Fort on the skyline. Book direct for our best rate.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={bookingLink} target="_blank" rel="noopener noreferrer" className="btn-brass inline-flex items-center gap-2 rounded-full px-7 py-4 text-[15px] font-semibold">
              Check availability <ArrowUpRight size={17} />
            </a>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn-outline-lux inline-flex items-center gap-2 rounded-full px-7 py-4 text-[15px] font-semibold">
              <MessageCircle size={17} /> WhatsApp us
            </a>
            <a href={callLink} className="inline-flex items-center gap-2 px-3 py-4 text-[15px] font-medium text-sand/85 hover:text-sand">
              <Phone size={16} /> {site.phone}
            </a>
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-sand/15 bg-sand/15 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.v} className="bg-ink/55 px-5 py-4 backdrop-blur-sm">
                <dt className="sr-only">{f.v}</dt>
                <dd className="font-serif text-2xl text-sand sm:text-3xl">{f.k}</dd>
                <dd className="mt-1 text-xs text-sand/70 sm:text-sm">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── INTRO ────────────────────────────────────────────── */}
      <section className="grain py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-gold-dark">Welcome</p>
            <h2 className="mt-5 font-serif text-4xl text-ink sm:text-5xl">
              A family-run hotel where your Jodhpur trip begins.
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-ink/70">
              Opposite M.G. Hospital near Jalori Gate, we&apos;re close to the station, the old city and the fort — so you spend less time in traffic and more time in the Blue City.
            </p>
            <div className="mt-10 grid grid-cols-2 gap-4">
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl">
                <Image src={v2.entrance.src} alt={v2.entrance.alt} fill sizes="(max-width:1024px) 50vw, 20vw" className="object-cover" />
              </div>
              <div className="relative mt-10 aspect-[3/4] overflow-hidden rounded-2xl">
                <Image src={v2.receptionDesk.src} alt={v2.receptionDesk.alt} fill sizes="(max-width:1024px) 50vw, 20vw" className="object-cover object-[60%_50%]" />
              </div>
            </div>
          </div>
          <ol className="lg:col-span-6 lg:col-start-7 lg:pt-16">
            {reasons.map((r, i) => (
              <Reveal key={r.n} delay={i * 0.06}>
                <li className="grid grid-cols-[3.5rem_1fr] gap-4 border-t border-ink/10 py-8">
                  <span className="font-serif text-xl text-gold-dark">{r.n}</span>
                  <div>
                    <h3 className="font-serif text-2xl text-ink">{r.t}</h3>
                    <p className="mt-2 leading-relaxed text-ink/65">{r.d}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ── ROOMS ────────────────────────────────────────────── */}
      <section className="bg-stone-50 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow text-gold-dark">Rooms</p>
              <h2 className="mt-5 max-w-xl font-serif text-4xl text-ink sm:text-5xl">Four ways to stay</h2>
            </div>
            <Link href="/rooms" className="inline-flex items-center gap-2 font-semibold text-ink hover:gap-3 transition-all">
              Compare all rooms <ArrowRight size={17} />
            </Link>
          </div>

          <div className="mt-14 grid gap-x-8 gap-y-16 md:grid-cols-2">
            {rooms.map((r, i) => {
              const cover = roomCover(r.slug);
              return (
                <Reveal key={r.slug} delay={(i % 2) * 0.08}>
                  <article className="group">
                    <Link href={`/rooms/${r.slug}`} className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-stone-200">
                      <Image
                        src={cover?.src || r.image}
                        alt={cover?.alt || `${r.name} at Hotel Siddhi Vinayak, Jodhpur`}
                        fill
                        sizes="(max-width:768px) 100vw, 50vw"
                        className="img-zoom object-cover"
                      />
                      <span className="absolute left-4 top-4 rounded-full bg-sand/90 px-3 py-1 text-xs font-semibold text-ink">{r.highlight}</span>
                    </Link>
                    <div className="mt-6 flex items-start justify-between gap-6">
                      <div>
                        <h3 className="font-serif text-3xl text-ink">
                          <Link href={`/rooms/${r.slug}`}>{r.name}</Link>
                        </h3>
                        <p className="mt-2 text-sm text-ink/60">{r.occupancy} · {r.bed} · {r.size}</p>
                        <p className="mt-3 max-w-md leading-relaxed text-ink/70">{r.bestFor}.</p>
                      </div>
                      <span className="shrink-0 text-right text-xs uppercase tracking-[0.18em] text-ink/45">{r.count} {r.count > 1 ? "rooms" : "room"}</span>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Link href={`/rooms/${r.slug}`} className="btn-ghost-dark inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
                        View room <ArrowRight size={15} />
                      </Link>
                      <a href={bookingLink} target="_blank" rel="noopener noreferrer" aria-label={`Book the ${r.name} — live rate`} className="btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
                        Live rate &amp; book <ArrowUpRight size={15} />
                      </a>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── ROOFTOP ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-indigo-deep py-24 text-sand sm:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-12">
          <div className="relative lg:col-span-7">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image src={v2.terraceNight.src} alt={v2.terraceNight.alt} fill sizes="(max-width:1024px) 100vw, 58vw" className="object-cover" />
            </div>
            <div className="absolute -bottom-10 right-4 hidden w-[42%] overflow-hidden rounded-2xl border-4 border-indigo-deep sm:block">
              <div className="relative aspect-[4/3]">
                <Image src={v2.fortViewDay.src} alt={v2.fortViewDay.alt} fill sizes="25vw" className="object-cover" />
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 lg:pl-6">
            <p className="eyebrow text-gold-light">Rooftop &amp; dining</p>
            <h2 className="mt-5 font-serif text-4xl sm:text-5xl">Dinner with Mehrangarh on the skyline</h2>
            <p className="mt-6 text-lg leading-relaxed text-sand/75">
              Our rooftop terrace looks straight across the old city to the fort. Come up for morning chai, or stay for a freshly cooked vegetarian dinner as the fort lights up.
            </p>
            <ul className="mt-8 space-y-3 text-sand/80">
              <li className="flex gap-3"><span className="mt-2.5 h-px w-6 bg-gold-light" />Pure-vegetarian Indian &amp; Marwari dishes</li>
              <li className="flex gap-3"><span className="mt-2.5 h-px w-6 bg-gold-light" />Room service through the day</li>
              <li className="flex gap-3"><span className="mt-2.5 h-px w-6 bg-gold-light" />Breakfast and meal plans on request</li>
            </ul>
            <Link href="/restaurant" className="btn-brass mt-10 inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold">
              See the rooftop &amp; menu <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── GALLERY STRIP ────────────────────────────────────── */}
      <section className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-gold-dark">Inside the hotel</p>
              <h2 className="mt-5 font-serif text-4xl text-ink sm:text-5xl">A look inside</h2>
            </div>
            <Link href="/gallery" className="hidden items-center gap-2 font-semibold text-ink hover:gap-3 transition-all sm:inline-flex">
              Full gallery <ArrowRight size={17} />
            </Link>
          </div>
          <div className="mt-12 grid auto-rows-[160px] grid-cols-2 gap-3 sm:auto-rows-[220px] md:grid-cols-4">
            {[
              { img: v2.lobby, cls: "col-span-2 row-span-2" },
              { img: roomCover("family-four-bed-room")!, cls: "" },
              { img: v2.corridor, cls: "" },
              { img: v2.rooftopDining, cls: "" },
              { img: roomCover("triple-deluxe-room")!, cls: "" },
            ].map(({ img, cls }) => (
              <Link key={img.src} href="/gallery" className={`group relative overflow-hidden rounded-2xl ${cls}`}>
                <Image src={img.src} alt={img.alt} fill sizes="(max-width:768px) 50vw, 25vw" className="img-zoom object-cover" />
              </Link>
            ))}
          </div>
          <Link href="/gallery" className="mt-8 inline-flex items-center gap-2 font-semibold text-ink sm:hidden">
            Full gallery <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* ── BOOK DIRECT ──────────────────────────────────────── */}
      <section className="bg-stone-100 py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="eyebrow text-gold-dark">Book direct</p>
              <h2 className="mt-5 font-serif text-4xl text-ink sm:text-5xl">Skip the middleman. Talk to the hotel.</h2>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={bookingLink} target="_blank" rel="noopener noreferrer" className="btn-gold inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold">
                  Check availability <ArrowUpRight size={16} />
                </a>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn-ghost-dark inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold">
                  <MessageCircle size={16} /> WhatsApp
                </a>
              </div>
            </div>
            <div className="grid gap-8 sm:grid-cols-3 lg:col-span-7">
              {directBenefits.map((b) => (
                <div key={b.t} className="border-t border-ink/15 pt-6">
                  <h3 className="font-serif text-2xl text-ink">{b.t}</h3>
                  <p className="mt-3 leading-relaxed text-ink/65">{b.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── REVIEWS ──────────────────────────────────────────── */}
      <Reviews />

      {/* ── LOCATION ─────────────────────────────────────────── */}
      <section className="bg-stone-50 py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-gold-dark">Location</p>
            <h2 className="mt-5 font-serif text-4xl text-ink sm:text-5xl">Close to everything you came for</h2>
            <p className="mt-6 leading-relaxed text-ink/65">{site.address.street}, {site.address.locality} {site.address.postalCode}</p>
            <dl className="mt-8">
              {distances.map((d) => (
                <div key={d.place} className="flex items-baseline justify-between gap-6 border-t border-ink/10 py-4">
                  <dt className="text-ink">{d.place}</dt>
                  <dd className="shrink-0 text-sm text-ink/55">{d.d}</dd>
                </div>
              ))}
            </dl>
            <Link href="/nearby-attractions" className="mt-6 inline-flex items-center gap-2 font-semibold text-ink hover:gap-3 transition-all">
              Things to do nearby <ArrowRight size={17} />
            </Link>
          </div>
          <div className="lg:col-span-7">
            <MapEmbed />
          </div>
        </div>
      </section>

      {/* ── EXPLORE ──────────────────────────────────────────── */}
      <section className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <p className="eyebrow text-gold-dark">Explore Jodhpur</p>
          <h2 className="mt-5 font-serif text-4xl text-ink sm:text-5xl">The Blue City, minutes away</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {attractionsData.slice(0, 3).map((a) => (
              <Link key={a.slug} href={`/attractions/${a.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                  <Image src={a.gallery[0].src} alt={a.name} fill sizes="(max-width:640px) 100vw, 33vw" className="img-zoom object-cover" />
                </div>
                <p className="mt-4 text-xs uppercase tracking-[0.18em] text-ink/50">{a.distance}</p>
                <h3 className="mt-1 font-serif text-2xl text-ink">{a.name}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── ENQUIRY ──────────────────────────────────────────── */}
      <section className="bg-stone-100 py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-gold-dark">Enquire</p>
            <h2 className="mt-5 font-serif text-4xl text-ink sm:text-5xl">Send your dates — we reply on WhatsApp</h2>
            <p className="mt-6 leading-relaxed text-ink/65">
              Prefer instant confirmation? <Link href="/booking" className="font-semibold text-ink underline underline-offset-4">Book direct online</Link>.
              {" "}Booking for a group, family function or wedding? <Link href="/booking-inquiry" className="font-semibold text-ink underline underline-offset-4">Send a booking inquiry</Link>.
            </p>
            <a href={site.social.google} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink">
              <Star size={15} className="fill-gold text-gold" /> {site.rating.value} on Google from {site.rating.count}+ reviews
            </a>
          </div>
          <div className="rounded-3xl bg-sand p-6 shadow-luxe sm:p-10 lg:col-span-7">
            <InquiryForm />
          </div>
        </div>
      </section>
    </>
  );
}
