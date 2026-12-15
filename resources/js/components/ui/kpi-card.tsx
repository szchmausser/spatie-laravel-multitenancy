import { Link } from "@inertiajs/react"
import React from "react"
import { Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { FOCUS_RING_CLASS } from "@/lib/focus-styles"
import { cn } from "@/lib/utils"

export type KpiCardTone = "neutral" | "error" | "attention" | "success" | "info"

export type KpiCardProps = {
  label: string
  value: string
  change?: number
  trend?: "up" | "down" | "neutral"
  icon?: LucideIcon
  tone?: KpiCardTone
  href?: string
  linkLabel?: string
  hint?: React.ReactNode
  footer?: React.ReactNode
  testId?: string
  className?: string
  children?: React.ReactNode
}

const TREND_ICON: Record<NonNullable<KpiCardProps["trend"]>, LucideIcon> = {
  up: TrendingUp,
  down: TrendingDown,
  neutral: Minus,
}

const TONE_CLASS: Record<KpiCardTone, string> = {
  neutral: "",
  error: "text-destructive",
  attention: "text-attention-foreground",
  success: "text-success",
  info: "text-info",
}

export function KpiCard({
  label,
  value,
  change,
  trend = "neutral",
  icon: Icon,
  tone = "neutral",
  href,
  linkLabel,
  hint,
  footer,
  testId,
  className,
  children,
}: KpiCardProps) {
  const TrendIcon = TREND_ICON[trend]
  const trendClass =
    trend === "up"
      ? "text-success"
      : trend === "down"
        ? "text-destructive"
        : "text-muted-foreground"

  const card = (
    <Card
      variant="stat"
      data-testid={
        testId ?? `kpi-card-${label.toLowerCase().replace(/\s+/g, "-")}`
      }
      className={cn(
        href && "transition-colors hover:border-primary/40",
        className
      )}
    >
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            {Icon && (
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-foreground">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            {label}
          </p>
          {change !== undefined && (
            <div
              className={cn(
                "flex items-center gap-0.5 text-xs font-medium tabular-nums",
                trendClass
              )}
            >
              <TrendIcon className="h-3 w-3" aria-hidden="true" />
              <span>
                {change > 0 ? "+" : ""}
                {change}%
              </span>
            </div>
          )}
        </div>
        <p
          className={cn(
            "text-3xl font-bold tabular-nums",
            TONE_CLASS[tone]
          )}
        >
          {value}
        </p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        {children}
        {footer}
      </CardContent>
    </Card>
  )

  if (href) {
    return (
      <Link
        href={href}
        aria-label={linkLabel}
        className={cn(
          "block rounded-lg",
          FOCUS_RING_CLASS
        )}
      >
        {card}
      </Link>
    )
  }

  return card
}
