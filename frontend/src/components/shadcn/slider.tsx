import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "@/lib/utils"

type SliderProps = React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & {
  thumbLabels?: string[] // aria-label từng nút kéo, VD ["Giá tối thiểu", "Giá tối đa"]
  thumbValueText?: (value: number) => string // Trình đọc màn hình đọc "10 triệu đồng" thay vì "10000000"
}

/**
 * Story 25.4: 1 nút kéo cho MỖI giá trị (bản shadcn gốc chỉ vẽ 1 nút → không làm được khoảng 2 đầu).
 * Nút nhìn thấy 24px nhưng vùng chạm 44px (lớp ::before trong suốt); nhấn → phóng nhẹ ngay khi chạm, tắt khi giảm chuyển động.
 */
const Slider = React.forwardRef<React.ElementRef<typeof SliderPrimitive.Root>, SliderProps>(
  ({ className, thumbLabels, thumbValueText, value, defaultValue, ...props }, ref) => {
    const count = (value ?? defaultValue ?? [0]).length
    return (
      <SliderPrimitive.Root
        ref={ref}
        value={value}
        defaultValue={defaultValue}
        className={cn("relative flex w-full touch-none select-none items-center h-11", className)}
        {...props}
      >
        <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-slate-300">
          <SliderPrimitive.Range className="absolute h-full bg-brand-accent" />
        </SliderPrimitive.Track>
        {Array.from({ length: count }, (_, i) => (
          <SliderPrimitive.Thumb
            key={i}
            aria-label={thumbLabels?.[i]}
            aria-valuetext={value && thumbValueText ? thumbValueText(value[i]) : undefined}
            className="relative block h-6 w-6 rounded-full border-2 border-brand-accent bg-white shadow-float cursor-grab active:cursor-grabbing transition-transform duration-fast ease-spring active:scale-110 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:pointer-events-none disabled:opacity-50 before:absolute before:-inset-2.5 before:content-['']"
          />
        ))}
      </SliderPrimitive.Root>
    )
  }
)
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
