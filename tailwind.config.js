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
        navy: '#13245B',
        royal: '#5A81DB',
        royalDark: '#486EC8',
        tile: '#DCE3F0',
        canvas: '#EEF2F7',
        brandBlue: '#5A81DB',
        brandTeal: '#0F766E',
        brandRose: '#BE123C',
        brandAmber: '#B45309'
      }
    }
  },
  plugins: []
}
