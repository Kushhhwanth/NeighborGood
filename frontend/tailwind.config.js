/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fdf7ef",
          100: "#f7e7d1",
          200: "#f2d1aa",
          500: "#d89a61",
          600: "#bf7f44",
          700: "#8a5730",
        },
      },
    },
  },
  plugins: [],
};
