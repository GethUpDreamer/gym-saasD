/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: '#f59e0b', // amber-ish accent, no primary blue
          soft: '#fbbf24',
        },
        soft: {
          DEFAULT: '#22c55e', // green accent
        },
      },
    },
  },
  plugins: [],
};

