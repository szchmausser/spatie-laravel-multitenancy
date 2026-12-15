import { Loader2Icon } from "lucide-react"

import { cn } from "@/lib/utils"

const SIZE_CLASS = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-6",
} as const

function Spinner({
  className,
  size = "md",
  label = "Loading",
  ...props
}: React.ComponentProps<"svg"> & {
  size?: keyof typeof SIZE_CLASS
  label?: string
}) {
  return (
    <Loader2Icon
      role="status"
      aria-label={label}
      className={cn(SIZE_CLASS[size], "animate-spin", className)}
      {...props}
    />
  )
}

export { Spinner }
