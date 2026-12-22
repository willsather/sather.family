import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-geist-serif)", "Georgia", "serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        parchment: {
          50: "#FCFBFA",
          100: "#FAF9F5",
          200: "#F3F0E8",
          300: "#E8E3D7",
          400: "#D8D0C0",
        },
        ink: {
          DEFAULT: "#1C1B18",
          muted: "#6B675E",
          subtle: "#9A958A",
        },
      },
    },
  },
  plugins: [],
};

export default config;
