/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#d9e6ff",
          500: "#5170ff",
          600: "#3d58e0",
          700: "#2e44b5",
        },
      },
    },
  },
  plugins: [],
};
