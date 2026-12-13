/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cs: {
          bg: 'var(--cs-bg-main)',
          secondary: 'var(--cs-bg-secondary)',
          sidebar: 'var(--cs-bg-sidebar)',
          chat: 'var(--cs-bg-chat)',
          surface: 'var(--cs-surface)',
          'surface-hover': 'var(--cs-surface-hover)',
          primary: 'var(--cs-primary)',
          accent: 'var(--cs-accent)',
          'text-primary': 'var(--cs-text-primary)',
          'text-secondary': 'var(--cs-text-secondary)',
          border: 'var(--cs-border)',
          'bubble-in': 'var(--cs-bubble-in)',
          'bubble-out': 'var(--cs-bubble-out)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 1px 3px rgba(15, 23, 42, 0.05)',
        glow: '0 1px 2px rgba(37, 99, 235, 0.12)',
      },
      backgroundImage: {
        'cs-gradient': 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
        'cs-gradient-soft': 'linear-gradient(135deg, #EFF6FF 0%, #F1F5F9 100%)',
      },
    },
  },
  plugins: [],
};
