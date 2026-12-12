/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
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
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(6, 2, 18, 0.45)',
        glow: '0 0 24px rgba(137, 87, 255, 0.28)',
        'glow-pink': '0 0 24px rgba(230, 75, 170, 0.28)',
      },
      backgroundImage: {
        'cs-gradient': 'linear-gradient(135deg, #8957FF 0%, #E64BAA 100%)',
        'cs-gradient-soft': 'linear-gradient(135deg, rgba(137, 87, 255, 0.22) 0%, rgba(230, 75, 170, 0.18) 100%)',
      },
    },
  },
  plugins: [],
};
