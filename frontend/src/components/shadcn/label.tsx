import * as React from "react"

import { cn } from "@/lib/utils"

// Story 25.4: thẻ <label> thường (bản cài mới import gói gộp `radix-ui` chỉ để bọc <label> → bỏ gói thừa)
const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn("text-sm font-medium leading-4 text-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-50", className)}
    {...props}
  />
))
Label.displayName = "Label"

export { Label }
