import type { Config } from 'tailwindcss';

/**
 * INO theme — "Aqua", the app's canonical light-mode design system.
 *
 * Every value here is a pointer into a CSS variable defined in app/globals.css.
 * That file is the single source of truth: nothing in this config carries a
 * literal color, radius or shadow, so the site re-skins from one :root block
 * and dark mode needs no `dark:` variants.
 *
 * Note: colors backed by var() cannot take Tailwind's `/alpha` modifier. The
 * recurring brand alphas are exposed as their own tokens (brand-a10 … a28).
 */
const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'var(--brand)',
          2: 'var(--brand-2)',
          sky: 'var(--brand-sky)',
          pale: 'var(--brand-pale)',
          mist: 'var(--brand-mist)',
          foam: 'var(--brand-foam)',
          ink: 'var(--brand-ink)',
          a10: 'var(--brand-a10)',
          a14: 'var(--brand-a14)',
          a20: 'var(--brand-a20)',
          a22: 'var(--brand-a22)',
          a28: 'var(--brand-a28)',
        },
        canvas: 'var(--bg)',
        elevated: 'var(--bg-elevated)',
        surface: {
          DEFAULT: 'var(--surface)',
          variant: 'var(--surface-variant)',
        },
        ink: {
          DEFAULT: 'var(--text)',
          secondary: 'var(--text-secondary)',
          faint: 'var(--text-faint)',
          'on-brand': 'var(--on-brand)',
        },
        hairline: 'var(--hairline)',
        success: {
          DEFAULT: 'var(--success)',
          ink: 'var(--success-ink)',
          wash: 'var(--success-wash)',
          line: 'var(--success-line)',
        },
        error: {
          DEFAULT: 'var(--error)',
          ink: 'var(--error-ink)',
          wash: 'var(--error-wash)',
          line: 'var(--error-line)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          ink: 'var(--warning-ink)',
          wash: 'var(--warning-wash)',
          line: 'var(--warning-line)',
        },
      },
      borderColor: {
        DEFAULT: 'var(--hairline)',
      },
      fontFamily: {
        sans: ['var(--font-manrope)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: 'var(--r-card)',
        large: 'var(--r-large)',
        button: 'var(--r-button)',
        chip: 'var(--r-chip)',
        pill: 'var(--r-pill)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        floating: 'var(--shadow-floating)',
        glow: 'var(--shadow-glow)',
      },
      backgroundImage: {
        'grad-primary': 'var(--grad-primary)',
        'grad-soft': 'var(--grad-soft)',
        'grad-hero': 'var(--grad-hero)',
        'grad-card': 'var(--grad-card)',
      },
      spacing: {
        // Screen edge padding (24px, 16px under 480px) as a usable utility.
        screen: 'var(--pad-screen)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'none' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
