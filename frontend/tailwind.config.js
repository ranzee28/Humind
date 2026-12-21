/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        humind: {
          // Unified Humind Cobalt + Calming Teal Accent
          cobalt: '#1353B4',
          'cobalt-dark': '#0F459A',
          'cobalt-deep': '#1353B4',
          ink: '#0B1B35',
          lime: '#4ED7C7', // Calming Teal harmonized with H+Heart logo
          surface: '#F4F7FC',
          primary: {
            50: '#EDF6FD',
            100: '#D6ECFA',
            200: '#BAE6FD',
            300: '#7DD3FC',
            400: '#5DADE2',
            500: '#4EA8DE', // Signature Humind Sky Blue
            600: '#1B65C8', // Deepened Interactive Cobalt
            700: '#1353B4', // Unified Cobalt (Hero, Grounding, Footer, Auth)
            800: '#1353B4', // Unified Cobalt
            900: '#0B1B35',
          },
          neutral: {
            50: '#F6F8FC',
            100: '#EDF1F7',
            200: '#DCE3EE',
            300: '#C3CEE0',
            400: '#8E9DB5',
            500: '#5C6C86',
            600: '#42516A',
            700: '#2A3952',
            800: '#16243D',
            900: '#0B1B35',
          },
          crisis: {
            50: '#FEF2F2',
            100: '#FEE2E2',
            200: '#FECACA',
            500: '#EF4444',
            600: '#DC2626',
            700: '#B91C1C',
          },
          wellness: {
            50: '#ECFDF5',
            100: '#D1FAE5',
            300: '#6EE7B7',
            500: '#10B981',
            700: '#047857',
          }
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -4px rgba(18, 84, 181, 0.08), 0 2px 6px -2px rgba(11, 27, 53, 0.04)',
        'soft-hover': '0 14px 32px -6px rgba(18, 84, 181, 0.16), 0 4px 12px -2px rgba(11, 27, 53, 0.06)',
        'hero': '0 24px 64px -20px rgba(11, 27, 53, 0.28)',
        'bezel': 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 1px 2px rgba(11, 27, 53, 0.06)',
      },
      transitionTimingFunction: {
        'humind': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
}
