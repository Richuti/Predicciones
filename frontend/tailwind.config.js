/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#6366f1',
          light:   '#818cf8',
          dark:    '#4f46e5',
        },
        surface: {
          DEFAULT:  '#030712',
          card:     '#0d1117',
          elevated: '#161b22',
          hover:    '#1c2230',
          border:   '#21262d',
          glow:     '#30363d',
        },
        win:  '#22c55e',
        loss: '#ef4444',
        hot:  '#f59e0b',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.65rem', { lineHeight: '1rem' }],
      },
      animation: {
        'fade-up':     'fadeUp 0.4s ease-out both',
        'slide-right': 'slideRight 0.4s cubic-bezier(0.16,1,0.3,1) both',
        'fade-in':     'fadeIn 0.25s ease-out both',
        'shimmer':     'shimmer 1.8s linear infinite',
        'live-pulse':  'livePulse 2s ease-in-out infinite',
        'spin':        'spin 1s linear infinite',
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          from: { transform: 'translateX(105%)' },
          to:   { transform: 'translateX(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        livePulse: {
          '0%,100%': { opacity: '1', transform: 'scale(1)' },
          '50%':     { opacity: '0.35', transform: 'scale(0.8)' },
        },
        spin: {
          from: { transform: 'rotate(0deg)' },
          to:   { transform: 'rotate(360deg)' },
        },
      },
      boxShadow: {
        'brand':    '0 0 30px rgba(99,102,241,0.3)',
        'card':     '0 2px 24px rgba(0,0,0,0.5)',
        'card-lg':  '0 8px 48px rgba(0,0,0,0.8)',
        'win':      '0 0 20px rgba(34,197,94,0.2)',
      },
    },
  },
  plugins: [],
}
