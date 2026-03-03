import lineClamp from "@tailwindcss/line-clamp";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
    colors: {
      brand: {
        primary: "#005F02",
        secondary: "#427A43",
        accent: "#E1D9BC",
        base: "#FFFDF1",
      },
    },
    },
  },
  plugins: [],
};