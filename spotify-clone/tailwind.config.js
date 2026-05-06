/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Premium Spotify-inspired palette
        bg: {
          base: "#000000",
          elevated: "#121212",
          highlight: "#1a1a1a",
          press: "#000000",
        },
        brand: {
          DEFAULT: "#1DB954",
          bright: "#1ED760",
          dark: "#169c46",
        },
        text: {
          primary: "#ffffff",
          secondary: "#b3b3b3",
          muted: "#6a6a6a",
        },
      },
      fontFamily: {
        sans: [
          "SF Pro Display",
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      backdropBlur: {
        xs: "2px",
      },
      animation: {
        "fade-in": "fadeIn 0.6s ease-out",
        "slide-up": "slideUp 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
