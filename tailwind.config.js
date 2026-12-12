/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}', './app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        graphite: {
          950: '#0b0e14',
          900: '#11151d',
          800: '#1a2030',
          700: '#232c42',
        },
        brand: {
          500: '#2f7bff',
          600: '#1f63e0',
          400: '#5b9bff',
        },
      },
    },
  },
  plugins: [],
};
