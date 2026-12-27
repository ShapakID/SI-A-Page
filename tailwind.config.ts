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
        grape: '#6d28d9',
        berry: '#db2777',
        coral: '#e11d48',
        tangerine: '#ea580c',
        sunny: '#facc15',
        sky2: '#0284c7',
        teal2: '#0f766e',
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
