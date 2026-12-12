import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#12131A",
          50: "#F4F4F6",
          100: "#E5E5EA",
          200: "#C7C8D1",
          300: "#9C9DAD",
          400: "#6B6C80",
          500: "#4A4B5C",
          600: "#34354420",
          700: "#26273299",
          800: "#1A1B24",
          900: "#12131A",
          950: "#0A0A0F",
        },
        paper: {
          DEFAULT: "#F5F6F8",
          card: "#FFFFFF",
        },
        brand: {
          50: "#EEF3FB",
          100: "#DCE6F6",
          200: "#B4C8EC",
          300: "#8AA8DD",
          400: "#5A82C9",
          500: "#2A4FA8",
          600: "#1E3A8A",
          700: "#16306F",
          800: "#11294D",
          900: "#0B1F3A",
        },
        accent: {
          amber: "#F59E0B",
          teal: "#0D9488",
          rose: "#E11D48",
          success: "#10B981",
          danger: "#EF4444",
          warning: "#F59E0B",
        },
        stage: {
          lead: "#64748B",
          contacted: "#3B82F6",
          proposal: "#8B5CF6",
          negotiation: "#F59E0B",
          won: "#10B981",
          lost: "#EF4444",
        },
      },
      fontFamily: {
        display: ["var(--font-sora)", "sans-serif"],
        sans: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jbmono)", "monospace"],
      },
      boxShadow: {
        soft: "0 1px 2px 0 rgb(18 19 26 / 0.04), 0 1px 6px -1px rgb(18 19 26 / 0.06)",
        card: "0 1px 3px 0 rgb(18 19 26 / 0.06), 0 4px 16px -4px rgb(18 19 26 / 0.08)",
        popover: "0 8px 30px -6px rgb(18 19 26 / 0.16)",
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-700px 0" },
          "100%": { backgroundPosition: "700px 0" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.2s ease-out",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
