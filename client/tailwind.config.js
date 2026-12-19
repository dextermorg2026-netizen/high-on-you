/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#FFFFFF",
        surface: "#FFF4F8",
        text: "#1D1433",
        muted: "#5F5672",
        border: "#F3DCE6",
        pink: {
          DEFAULT: "#FFBFD8",
          deep: "#C9155D",
        },
        blue: {
          DEFAULT: "#C8D3FF",
          deep: "#2B45D4",
        },
        sun: "#FFC02E",
        leaf: "#3DCB93",
        success: "#0A7A52",
        danger: "#C0281C",
      },
      fontFamily: {
        display: ["'Bricolage Grotesque'", "'Figtree'", "sans-serif"],
        sans: ["'Figtree'", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
      },
      boxShadow: {
        subtle: "0 1px 3px 0 rgba(0, 0, 0, 0.04)",
        art: "0 18px 40px -12px rgba(29, 20, 51, 0.45)",
        card: "0 2px 8px -2px rgba(31, 31, 36, 0.06)",
      },
    },
  },
  plugins: [],
};
