/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.js",
    "./public/js/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFBF7',
          100: '#FAF6EE',
          200: '#F3ECE0',
          300: '#EAE0CE',
        },
        beige: {
          100: '#F0E6D8',
          200: '#E5D5C0',
          300: '#D4BFA4',
          400: '#C2A684',
        },
        cocoa: {
          300: '#A6876B',
          400: '#8D6E53',
          500: '#6F523B',
          600: '#563D2A',
          700: '#422E20',
          800: '#2E1F16',
          900: '#1F150E',
        },
        blush: {
          50: '#FDF6F4',
          100: '#F8E8E3',
          200: '#EFD2CA',
          300: '#DEB3A7',
          400: '#C78E7F',
        },
        sage: {
          50: '#F4F7F3',
          100: '#E6ECE4',
          200: '#CFDBCB',
          300: '#AEBFAA',
          500: '#6D8569',
        },
        honey: {
          100: '#FBF2DC',
          200: '#F2DDA8',
          400: '#D6AA55',
          500: '#BC8D37',
        }
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(66, 46, 32, 0.08)',
        card: '0 6px 24px -8px rgba(66, 46, 32, 0.07)',
        lift: '0 16px 40px -12px rgba(66, 46, 32, 0.14)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        }
      },
      animation: {
        'fade-up': 'fadeUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'float-slow': 'floatSlow 5s ease-in-out infinite',
      }
    },
  },
  plugins: [],
};
