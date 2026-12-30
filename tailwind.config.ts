import type { Config } from 'tailwindcss';

/* Weavers Nation palette. Taken from the tiranga, then dyed deeper so it works on screen and passes AA. */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        saffron: { DEFAULT: '#F58220', light: '#FFB366', tint: '#FFF1E0', deep: '#B04A00' },
        leaf: { DEFAULT: '#0E7A35', light: '#7DBE8E', tint: '#E8F4EB', deep: '#0A5426' },
        navy: { DEFAULT: '#17196B', deep: '#0E0F45', soft: '#565A8C', tint: '#EDEEF8' },
        ink: '#14143F',
        khadi: '#FAF8F4',
        line: '#DFDFEB',
        sindoor: '#B3192B',
        zari: '#C99A2E',
      },
      fontFamily: {
        display: ['"Google Sans Variable"', 'Nirmala UI', 'system-ui', 'sans-serif'],
        sans: ['"Google Sans Variable"', 'Nirmala UI', 'system-ui', 'sans-serif'],
      },
      borderRadius: { card: '24px' },
      boxShadow: {
        lift: '0 0 0 1px rgb(20 20 63 / .05), 0 2px 4px -1px rgb(20 20 63 / .06), 0 14px 32px -12px rgb(20 20 63 / .18)',
        bar: '0 -1px 0 rgb(20 20 63 / .08), 0 -10px 30px -12px rgb(20 20 63 / .16)',
      },
      maxWidth: { page: '1520px' },
      transitionTimingFunction: { out: 'cubic-bezier(.16,1,.3,1)' },
    },
  },
  plugins: [],
};
export default config;
