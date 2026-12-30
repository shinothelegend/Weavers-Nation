import type { Config } from 'tailwindcss';

/* Weavers Nation palette. Taken from the tiranga, then dyed deeper so it works on screen and passes AA. */
const v = (n: string) => `rgb(var(--${n}) / <alpha-value>)`;

/* Names that flip in dark mode read a variable from globals.css. Plain hex stays the same in both. */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        saffron: { DEFAULT: '#F58220', light: '#FFB366', tint: v('saffron-tint'), deep: v('saffron-deep') },
        leaf: { DEFAULT: v('leaf'), light: '#7DBE8E', tint: v('leaf-tint'), deep: v('leaf-deep') },
        navy: { DEFAULT: v('navy'), deep: '#0E0F45', soft: v('navy-soft'), tint: v('navy-tint') },
        ink: '#14143F',
        body: v('body'),
        page: v('page'),
        card: v('card'),
        khadi: v('khadi'),
        line: v('line'),
        edge: v('edge'),
        pick: { DEFAULT: v('pick'), ink: v('pick-ink'), hover: v('pick-hover') },
        bar: v('bar'),
        sindoor: v('sindoor'),
        zari: '#C99A2E',
        tile: { sand: v('tile-sand'), leaf: v('tile-leaf'), sky: v('tile-sky'), clay: v('tile-clay') },
      },
      // Coloured grounds keep their dye at night; only text, lines and tints flip.
      backgroundColor: { navy: { DEFAULT: '#17196B', deep: '#0E0F45', tint: v('navy-tint') }, leaf: { DEFAULT: '#0E7A35', tint: v('leaf-tint') }, sindoor: '#B3192B' },
      fontFamily: {
        display: ['"Google Sans Variable"', 'Nirmala UI', 'system-ui', 'sans-serif'],
        sans: ['"Google Sans Variable"', 'Nirmala UI', 'system-ui', 'sans-serif'],
      },
      borderRadius: { card: '24px' },
      boxShadow: {
        lift: 'var(--lift)',
        bar: 'var(--bar-up)',
      },
      maxWidth: { page: '1520px' },
      transitionTimingFunction: { out: 'cubic-bezier(.16,1,.3,1)' },
    },
  },
  plugins: [],
};
export default config;
