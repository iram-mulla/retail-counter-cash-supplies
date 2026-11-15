import type { Config } from "tailwindcss";
import path from "path";

const config: Config = {
  content: [
    path.join(__dirname, "app/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(__dirname, "components/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(__dirname, "pages/**/*.{js,ts,jsx,tsx,mdx}"),
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./frontend/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./frontend/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#F0F4F8",
          100: "#D9E2EC",
          200: "#BCCCDC",
          300: "#9FB3C8",
          400: "#829AB1",
          500: "#627D98",
          600: "#486581",
          700: "#334E68",
          800: "#1B365D",
          900: "#0F2744",
          950: "#09172A",
        },
        brand: {
          primary: "#0F2744",
          secondary: "#1B365D",
          accent: "#0284C7",
          highlight: "#0284C7",
          surface: "#F8FAFC",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        subtle: "0 1px 3px 0 rgba(15, 39, 68, 0.06), 0 1px 2px 0 rgba(15, 39, 68, 0.04)",
        card: "0 4px 6px -1px rgba(15, 39, 68, 0.08), 0 2px 4px -1px rgba(15, 39, 68, 0.04)",
        cardHover: "0 10px 15px -3px rgba(15, 39, 68, 0.12), 0 4px 6px -2px rgba(15, 39, 68, 0.05)",
      },
    },
  },
  plugins: [],
};
export default config;
