import type { Config } from "tailwindcss";

export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // v2 "Modern Marwar" palette — indigo night (from the SV logo navy),
        // warm sandstone ivory and a muted brass accent. Token names are kept
        // from v1 so every page re-skins without per-page edits.
        gold: {
          DEFAULT: "#B4864B", // brass (accent)
          light: "#EADCC4",   // pale sandstone
          dark: "#8C5F2C",    // deep brass (text accent on light bg)
          rich: "#C99A5B",    // hover
        },
        bronze: "#8C5F2C",
        champagne: "#EADCC4",
        espresso: "#14112B",
        ink: "#14112B",       // indigo-black (primary text / dark sections)
        indigo: { DEFAULT: "#261668", deep: "#1B1250", soft: "#3A2C86" },
        brand: { blue: "#007AC2", red: "#E42026" },
        sand: "#F6F1E9",      // sandstone ivory (background)
        stone: { 50: "#FBF8F3", 100: "#F3ECE1", 200: "#E6DCCB", 300: "#CDBFA8" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "Cambria", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        luxe: "0.35em",
      },
      boxShadow: {
        luxe: "0 18px 50px -28px rgba(20,17,43,0.35)",
        "luxe-lg": "0 30px 70px -30px rgba(20,17,43,0.45)",
        gold: "0 10px 26px -14px rgba(20,17,43,0.45)",
        "gold-hover": "0 16px 34px -14px rgba(20,17,43,0.55)",
      },
      backgroundImage: {
        "gold-cta": "linear-gradient(135deg, #B4864B 0%, #C99A5B 100%)",
        "gold-sheen": "linear-gradient(120deg, #EADCC4 0%, #D9C3A0 100%)",
      },
      keyframes: {
        shine: {
          "0%": { left: "-120%" },
          "100%": { left: "140%" },
        },
        floaty: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
      animation: {
        floaty: "floaty 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
