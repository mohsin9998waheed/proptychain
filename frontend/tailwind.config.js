/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#07090F",
        navy: "#0C111B",
        panel: "#121A28",
        panel2: "#182233",
        line: "rgba(212, 175, 55, 0.16)",
        gold: {
          DEFAULT: "#D4AF37",
          dim: "#A8892D",
          bright: "#F0D78C",
        },
        cream: "#F4EEE2",
        mute: "#8A93A3",
        good: "#3FAF7F",
        bad: "#D46767",
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ['"Outfit"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        gold: "0 0 0 1px rgba(212,175,55,0.18), 0 24px 60px rgba(0,0,0,0.35)",
      },
    },
  },
  plugins: [],
};
