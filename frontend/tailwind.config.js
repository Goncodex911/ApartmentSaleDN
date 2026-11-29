import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      colors: {
        // Token semantic của shadcn/ui (nối vào CSS variables trong src/index.css)
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          1: 'hsl(var(--chart-1))',
          2: 'hsl(var(--chart-2))',
          3: 'hsl(var(--chart-3))',
          4: 'hsl(var(--chart-4))',
          5: 'hsl(var(--chart-5))',
        },
        // Design tokens (Story 12.1) — dùng tên theo VAI TRÒ thay vì tên màu:
        // navy = thương hiệu / chữ cấp 1; accent = hành động chính, tab đang chọn, viền focus;
        // gold = điểm nhấn cao cấp — CHỈ dùng trên nền navy (tương phản ~6.8:1), không làm chữ trên nền trắng
        brand: {
          navy: '#0f2a45',
          'navy-soft': '#1b3d63',
          accent: '#4f46e5',
          'accent-dark': '#4338ca',
          gold: '#d4a94f',
          'gold-light': '#f1d999',
        },
        // Nền phân cấp: 0 = thẻ / hộp thoại, 1 = nền trang, 2 = khối phụ (chip, ô xám)
        surface: {
          0: '#ffffff',
          1: '#f8fafc',
          2: '#f1f5f9',
        },
        // Giữ cho code cũ (trước Story 12.1) — trùng giá trị với brand.accent; DEFAULT/foreground dùng cho shadcn/ui
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
        },
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
