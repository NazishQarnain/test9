/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  // IMPORTANT: this app has no separate templates — every screen is built by
  // JS functions writing Tailwind classes into template-literal HTML strings
  // (see home.js, chat.js, profile.js, etc). Tailwind's CLI only generates CSS
  // for classes it can *see* as literal text in these files, so every .js file
  // must be listed here. If you add a new .js file to the project, add it below
  // (or just use the '*.js' glob, which already covers the whole root folder).
  content: [
    './index.html',
    './*.js',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
      },
      colors: {
        nova: {
          50: '#faf5ff',
          100: '#f3e8ff',
          400: '#c084fc',
          500: '#a855f7',
          600: '#9333ea',
          700: '#7e22ce',
        },
      },
    },
  },
  plugins: [],
};
