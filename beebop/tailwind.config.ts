import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── BeeBop Brand — Warm Honey Gold ──
        brand: {
          50:  "#FDF9EC",
          100: "#FAF0CE",
          200: "#F5E49F",
          400: "#EDCE5E",
          500: "#E6C44A", // Primary Gold
          600: "#C9A227", // Gold Hover / Depth
          700: "#A8891E",
          800: "#7D6617",
          900: "#5A4A11",
        },
        // ── Housing — Blue ──
        housing: {
          50:  "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
        },
        // ── Charcoal surfaces ──
        charcoal: {
          DEFAULT: "#1C1C1E", // Primary Charcoal — sidebar, dark UI
          light:   "#2A2A2D", // Secondary Charcoal — borders, hover states
        },
        // ── Warm neutral backgrounds ──
        ivory: {
          DEFAULT: "#F8F7F3", // Off-White Base — page backgrounds
          dark:    "#F1EFE9", // Pale Linen — subtle/inset backgrounds
          deep:    "#E5E3DC", // Deeper linen — sidebar background
          border:  "#D9D7D0", // Sidebar borders / hover
        },
      },
    },
  },
  plugins: [],
};

export default config;
