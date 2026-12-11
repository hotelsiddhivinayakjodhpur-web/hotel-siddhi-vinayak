import Reveal from "./Reveal";

export default function SectionTitle({ eyebrow, title, subtitle, light = false, align = "center" }: { eyebrow?: string; title: string; subtitle?: string; light?: boolean; align?: "center" | "left" }) {
  const center = align === "center";
  return (
    <Reveal className={`mb-12 max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className={`eyebrow mb-4 ${light ? "text-gold-light" : "text-gold-dark"}`}>{eyebrow}</p>}
      <h2 className={`font-serif text-3xl sm:text-4xl lg:text-[2.9rem] ${light ? "text-sand" : "text-ink"}`}>{title}</h2>
      {subtitle && <p className={`mt-5 text-base leading-relaxed sm:text-lg ${light ? "text-sand/75" : "text-ink/65"}`}>{subtitle}</p>}
    </Reveal>
  );
}
