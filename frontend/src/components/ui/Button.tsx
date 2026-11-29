import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Nút dùng chung (Story 12.1 → 22.1 dựng trên nền shadcn: cva + Radix Slot, token màu).
 * Giữ API cũ (variant / size / loading / icon) để 36+ nơi gọi không phải sửa.
 * Khác shadcn gốc: cao 44px trên điện thoại (vùng chạm), "danger" giữ rose-600 (chữ trắng đạt tương phản 4.5:1).
 */
// Story 24.1: dùng token duration-fast cho phản hồi nhấn
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold cursor-pointer transition-[background-color,transform] duration-fast active:scale-[0.98] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-brand-accent-dark',
        secondary: 'bg-brand-navy text-white hover:bg-brand-navy-soft',
        outline: 'border border-input bg-background text-slate-800 hover:bg-accent',
        ghost: 'text-slate-700 hover:bg-accent',
        danger: 'bg-rose-600 text-white hover:bg-rose-700',
      },
      // sm vẫn cao 44px trên điện thoại, gọn 36px từ màn sm trở lên
      size: { sm: 'h-11 sm:h-9 px-3 text-sm', md: 'h-11 px-4 text-sm', lg: 'h-12 px-5 text-base' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  }
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
    icon?: React.ElementType;
    asChild?: boolean; // Bọc phần tử khác (VD <a>) mà vẫn mang kiểu nút
  };

/** `loading` hiện vòng quay và khóa nút để không gửi 2 lần. */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant, size, loading = false, icon: Icon, asChild = false, className, disabled, children, type = 'button', ...rest }, ref) => {
    const classes = cn(buttonVariants({ variant, size }), className);
    if (asChild) return <Slot ref={ref} className={classes} {...rest}>{children}</Slot>;
    return (
      <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={classes} {...rest}>
        {loading ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden /> : Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden />}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
