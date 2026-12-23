import * as React from "react"

import { cn } from "@/lib/utils"

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-12 w-full rounded-2xl border border-line bg-paper px-4 py-2 text-[15px] text-ink transition-all duration-200 placeholder:text-ink-soft/[0.55] focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/[0.15] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
