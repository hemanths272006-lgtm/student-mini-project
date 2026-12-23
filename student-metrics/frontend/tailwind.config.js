/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      fontSize: {
        xs: ['12px', { lineHeight: '16px' }],
        sub: ['13px', { lineHeight: '18px' }],
        sm: ['14px', { lineHeight: '20px' }],
        base: ['16px', { lineHeight: '24px' }],
        xl: ['20px', { lineHeight: '28px' }],
        '2xl': ['24px', { lineHeight: '30px' }],
        '3xl': ['30px', { lineHeight: '36px' }],
      },
      colors: {
        brand: {
          DEFAULT: '#1F4E8C',
          hover: '#173D6E',
          tint: '#EAF1FA',
          border: '#C7D9F2',
        },
        app: '#F7F8FA',
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F9FAFB',
        },
        line: {
          DEFAULT: '#E5E7EB',
          strong: '#D1D5DB',
        },
        ink: {
          DEFAULT: '#111827',
          secondary: '#4B5563',
          muted: '#9CA3AF',
        },
        status: {
          success: '#15803D',
          'success-bg': '#ECFDF3',
          'success-border': '#BBF7D0',
          warning: '#B45309',
          'warning-bg': '#FFFBEB',
          'warning-border': '#FDE68A',
          danger: '#B91C1C',
          'danger-bg': '#FEF2F2',
          'danger-border': '#FECACA',
        },
        // Keep legacy semantic aliases mapped cleanly to flat institutional tokens
        primary: {
          50: '#EAF1FA',
          100: '#D6E4F5',
          500: '#1F4E8C',
          600: '#1F4E8C',
          700: '#173D6E',
        },
        fast: {
          50: '#ECFDF3',
          100: '#D1FAE5',
          500: '#15803D',
          600: '#15803D',
          700: '#15803D',
        },
        average: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          500: '#B45309',
          600: '#B45309',
          700: '#B45309',
        },
        slow: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          500: '#B91C1C',
          600: '#B91C1C',
          700: '#B91C1C',
        },
      },
      borderRadius: {
        none: '0px',
        sm: '4px',
        DEFAULT: '6px',
        md: '6px',
        lg: '8px',
        full: '9999px',
      },
      boxShadow: {
        none: 'none',
        popover: '0 4px 16px rgba(17, 24, 39, 0.08)',
      },
    },
  },
  plugins: [],
};
