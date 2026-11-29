import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Story 24.7: 3 cấp bóng — thẻ / nút nổi trên bản đồ / hộp thoại & bảng trượt
      boxShadow: {
        card: '0 1px 2px rgb(15 23 42 / 0.04), 0 1px 3px rgb(15 23 42 / 0.06)',
        float: '0 2px 6px rgb(15 23 42 / 0.08), 0 8px 20px rgb(15 23 42 / 0.10)',
        dialog: '0 12px 32px rgb(15 23 42 / 0.16), 0 32px 64px rgb(15 23 42 / 0.12)',
      },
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
      // Token chuyển động & animation dùng lại (Story 24.1)
      transitionDuration: {
        fast: 'var(--dur-fast)',
        base: 'var(--dur-base)',
        slow: 'var(--dur-slow)',
      },
      transitionTimingFunction: {
        out: 'var(--ease-out)',
        spring: 'var(--ease-spring)',
        'spring-bouncy': 'var(--ease-spring-bouncy)',
      },
      keyframes: {
        progress: { '0%': { transform: 'scaleX(0)' }, '30%': { transform: 'scaleX(0.5)' }, '100%': { transform: 'scaleX(0.9)' } }, // Story 24.2: thanh chờ tiến nhanh rồi chậm
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'fade-out': { from: { opacity: '1' }, to: { opacity: '0' } },
        'rise-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        progress: 'progress 8s cubic-bezier(0.1, 0.7, 0.3, 1) forwards',
        'fade-in': 'fade-in var(--dur-base) var(--ease-out) both',
        'fade-out': 'fade-out var(--dur-base) var(--ease-out) both',
        // backwards (không phải both): chạy xong KHÔNG giữ transform → phần tử fixed bên trong (hộp copy tay…) không bị nhốt trong thẻ
        'rise-in': 'rise-in var(--dur-base) var(--ease-spring) backwards',
        'scale-in': 'scale-in var(--dur-base) var(--ease-spring) backwards',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
