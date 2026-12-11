import Image from "next/image";

// v2 page hero — left-aligned editorial title over a real photo with an indigo
// tint. Server component, no entrance animation, so the image is the LCP and
// paints immediately.
export default function PageHero({ title, subtitle, image }: { title: string; subtitle?: string; image: string }) {
  return (
    <section className="relative flex h-[58vh] min-h-[400px] items-end overflow-hidden bg-ink">
      <Image src={image} alt={title} fill priority sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 hero-overlay" />
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-14 sm:pb-16">
        <p className="eyebrow text-gold-light/90">Hotel Siddhi Vinayak · Jodhpur</p>
        <h1 className="mt-4 max-w-3xl font-serif text-4xl text-sand sm:text-5xl lg:text-6xl">{title}</h1>
        {subtitle && <p className="mt-4 max-w-xl text-base text-sand/80 sm:text-lg">{subtitle}</p>}
      </div>
    </section>
  );
}
