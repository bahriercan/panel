/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace']
      },
      colors: {
        navy: '#0F172A',
        brandBlue: '#1D4ED8',
        brandTeal: '#0F766E',
        brandRose: '#BE123C',
        brandAmber: '#B45309'
      }
    }
  },
  plugins: []
}
