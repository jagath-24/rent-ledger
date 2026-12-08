/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#182b49',
        brass: '#b88439',
        paper: '#f7f6f2',
        sea: '#e8edf3',
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 12px 34px rgba(24, 43, 73, 0.055)',
      },
    },
  },
  plugins: [],
};
