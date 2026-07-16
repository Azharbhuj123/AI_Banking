/** @type {import('tailwindcss').Config} */
const assets = require('./src/assets/images/tailwind.svg')
const { join } = require('path');

module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};