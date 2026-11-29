/** @type {import('tailwindcss').Config} */
const brandColors = {
  50: "#fbf8f3",
  100: "#f3eadc",
  200: "#e5d4bd",
  300: "#d1b796",
  400: "#b89a76",
  500: "#967653",
  600: "#7f6247",
  700: "#68513c",
  800: "#504031",
  900: "#3b3028",
};

module.exports = {
  content: ["./views/**/*.{html,ejs}"],
  theme: {
    extend: {
      colors: {
        brand: brandColors,
        red: brandColors,
        sand: {
          50: "#f8f6f1",
          100: "#f0ece4",
          200: "#e5ded2",
          300: "#d5c8b7",
          400: "#c3ae98",
          500: "#ad9277",
          600: "#8d755f",
          700: "#705d4f",
          800: "#54463d",
          900: "#39312d",
        },
      },
    },
  },
  plugins: [],
};

