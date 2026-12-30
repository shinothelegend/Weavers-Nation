import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        azure: {
          DEFAULT: '#00A8FF',
          hover: '#0090DC',
          light: '#7ACBFF',
          pale: '#BFE6FF',
          subtle: '#E8F5FF',
        },
        sky: {
          light: '#7ACBFF',
          pale: '#BFE6FF',
          soft: '#EAF6FF',
        },
        ink: {
          DEFAULT: '#000000',
          rich: '#0B1528',
          muted: '#4A5568',
          subtle: '#718096',
        },
      },
      fontFamily: {
        cursive: ['"Caveat"', 'cursive'],
        display: ['"Playfair Display"', 'serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Instrument Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      keyframes: {
        'fade-slide-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-subtle': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.03)' },
        },
      },
      animation: {
        'fade-slide-up': 'fade-slide-up 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-subtle': 'pulse-subtle 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
