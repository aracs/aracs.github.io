/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './Dashboard/index.html'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Readex Pro"', 'sans-serif'],
        display: ['"Alexandria"', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#0F3560',
          deep: '#0A2545',
          green: '#16803C',
          gold: '#E2A812',
          paper: '#F7F6F2',
        }
      }
    }
  },
  corePlugins: {
    preflight: true,
  }
}
