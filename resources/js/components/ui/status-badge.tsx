import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import {
  STATUS_TONE_VARIANT,
  type StatusTone,
} from "@/lib/status-styles"
import { cn } from "@/lib/utils"

export type { StatusTone }

/**
 * Single semantic status badge for the product console:
 * destructive = error, amber = attention, success/info = positive/neutral
 * semantic states, neutral = verified/info, muted = inactive/unknown.
 * Color always pairs with a text label.
 */
export function StatusBadge({
  tone,
  className,
  children,
  testId,
  size,
}: {
  tone: StatusTone
  className?: string
  children: ReactNode
  testId?: string
  size?: "default" | "count"
}) {
  return (
    <Badge
      variant={STATUS_TONE_VARIANT[tone]}
      size={size}
      className={cn(className)}
      data-testid={testId}
    >
      {children}
    </Badge>
  )
}
