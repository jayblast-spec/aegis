/** @type {import('tailwindcss').Config} */
// Light, professional system: white canvas, near-black ink, one green accent.
// Green #3ecf8e is a fill colour only (with ink text on it); green TEXT uses
// brand-text (#047857) because #3ecf8e fails contrast on white.
module.exports = {
  content: ['./app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: { DEFAULT: '#ffffff', soft: '#fafafa' },
        ink: { DEFAULT: '#171717', 2: '#212121', mute: '#707070', faint: '#9a9a9a' },
        hairline: { DEFAULT: '#dfdfdf', strong: '#c7c7c7', cool: '#ededed' },
        brand: { DEFAULT: '#3ecf8e', deep: '#24b47e', text: '#047857', tint: '#effbf5' },
        night: { DEFAULT: '#1c1c1c', soft: '#202020', line: '#2e2e2e' },
      },
      fontFamily: {
        sans: ['var(--font-geist)', '"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'Menlo', 'Monaco', 'Consolas', '"Liberation Mono"', 'monospace'],
      },
      fontSize: {
        'display-xxl': ['64px', { lineHeight: '1.1', letterSpacing: '-1.92px', fontWeight: '500' }],
        'display-xl': ['48px', { lineHeight: '1.1', letterSpacing: '-1.44px', fontWeight: '500' }],
        'display-lg': ['36px', { lineHeight: '1.15', letterSpacing: '-0.72px', fontWeight: '500' }],
        'display-md': ['28px', { lineHeight: '1.2', letterSpacing: '-0.42px', fontWeight: '500' }],
        'heading-lg': ['22px', { lineHeight: '1.2', fontWeight: '500' }],
        'heading-md': ['18px', { lineHeight: '1.4', fontWeight: '500' }],
        'body-lg': ['18px', { lineHeight: '1.55' }],
        caption: ['13px', { lineHeight: '1.45' }],
        micro: ['12px', { lineHeight: '1.45' }],
      },
      borderRadius: { xs: '4px', sm: '6px', md: '8px', lg: '12px', xl: '16px' },
      boxShadow: {
        lift: '0 1px 3px rgba(0,0,0,0.06)',
        float: '0 8px 24px rgba(0,0,0,0.08)',
        modal: '0 16px 48px rgba(0,0,0,0.12)',
      },
      maxWidth: { container: '1280px' },
    },
  },
  plugins: [],
}
