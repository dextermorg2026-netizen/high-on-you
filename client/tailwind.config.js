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
        surface: "#FAF7F8",
        text: "#1F1F24",
        muted: "#6B6B76",
        border: "#ECE7EA",
        pink: {
          DEFAULT: "#F4C6D7",
          deep: "#E58FB0",
        },
        blue: {
          DEFAULT: "#BFD7EA",
          deep: "#6C9BC4",
        },
        success: "#5BAA7C",
        danger: "#D9534F",
      },
      fontFamily: {
        serif: ["'Fraunces'", "'DM Serif Display'", "Georgia", "serif"],
        sans: ["'Inter'", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
      },
      boxShadow: {
        subtle: "0 1px 3px 0 rgba(0, 0, 0, 0.04)",
        card: "0 2px 8px -2px rgba(31, 31, 36, 0.06)",
      },
    },
  },
  plugins: [],
};
