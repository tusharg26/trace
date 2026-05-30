import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Monochrome system. Background is near-black; foreground near-white.
        bg: "#0A0A0A",
        surface: "#121212",
        "surface-2": "#161616",
        line: "#1F1F1F",
        "line-2": "#2A2A2A",
        foreground: "#F5F5F5",
        muted: "#9A9A9A",
        faint: "#6E6E6E",
        // Single restrained signal, reserved for the strongest assurances only.
        accent: "#F5F5F5",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      letterSpacing: {
        brand: "0.18em",
        label: "0.14em",
      },
      borderRadius: {
        xl: "14px",
        "2xl": "18px",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
