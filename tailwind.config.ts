import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./components/**/*.{ts,tsx}', './app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ink/paper/card mengikuti mode terang/gelap lewat CSS variable di globals.css
        ink: 'rgb(var(--ink) / <alpha-value>)',
        paper: 'rgb(var(--paper) / <alpha-value>)',
        card: 'rgb(var(--card) / <alpha-value>)',
        // Palet logo kelas SI-A25: perisai navy, teal, cyan, biru es.
        navy: '#041e42',
        deep: '#064e6e',
        tealbrand: '#0b7f8c',
        cyanbrand: '#22c7dd',
        ice: '#dff6fb',
      },
      fontFamily: {
        sans: ['ui-rounded', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Georgia', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        pop: '6px 6px 0 rgb(var(--ink))',
        popSm: '3px 3px 0 rgb(var(--ink))',
      },
    },
  },
  plugins: [],
};
export default config;
