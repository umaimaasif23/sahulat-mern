/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#0f1f1a',
        paper: '#f4f8f6',
        line: '#dbe5e0',
        brand: {
          50: '#effaf6', 100: '#d6f2e8', 200: '#aee4d2', 300: '#79cdb4', 400: '#43b093',
          500: '#1f9279', 600: '#0b7a63', 700: '#0a6050', 800: '#0b4c41', 900: '#0a3d35',
        },
        saffron: { 100: '#fdf0d5', 400: '#f2b24c', 500: '#e8a33d', 600: '#c9851e' },
      },
      boxShadow: { card: '0 1px 2px rgba(15,31,26,.05), 0 6px 20px -8px rgba(15,31,26,.10)' },
    },
  },
  plugins: [],
};
