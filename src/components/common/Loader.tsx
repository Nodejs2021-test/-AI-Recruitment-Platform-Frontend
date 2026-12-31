import * as React from "react"
import * as ProgressPrimitive from "@radix-ui/react-progress"
import { Loader2 } from "lucide-react"

import { cn } from '@/utils/helpers.js';

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & { indicatorClassName?: string }
>(({ className, value, indicatorClassName, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    className={cn(
      "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
      className
    )}
    {...props}
  >
    <ProgressPrimitive.Indicator
      className={cn("h-full w-full flex-1 bg-primary transition-all", indicatorClassName)}
      style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
    />
  </ProgressPrimitive.Root>
))
Progress.displayName = ProgressPrimitive.Root.displayName

/** Shows that something is still loading. */
const Loader = ({ label = "Loading...", className }: { label?: string; className?: string }) => (
  <div role="status" className={cn("flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground", className)}>
    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
    {label}
  </div>
)

/** Fills the page while its code or data is loading. */
const PageLoader = ({ label = "Loading..." }: { label?: string }) => (
  <Loader label={label} className="min-h-screen" />
)

export { Loader, PageLoader, Progress }
