import * as React from "react"

import { cn } from "@/lib/utils"

type CardVariant = "default" | "flush" | "stat"
type CardDensity = "comfortable" | "dense"

const CardContext = React.createContext<{
  variant: CardVariant
  density: CardDensity
}>({ variant: "default", density: "comfortable" })

function Card({
  className,
  variant = "default",
  density = "comfortable",
  ...props
}: React.ComponentProps<"div"> & {
  variant?: CardVariant
  density?: CardDensity
}) {
  return (
    <CardContext.Provider value={{ variant, density }}>
      <div
        data-slot="card"
        data-variant={variant}
        data-density={density}
        className={cn(
          "bg-card text-card-foreground flex flex-col rounded-lg border",
          variant === "flush"
            ? "gap-0 overflow-hidden py-0"
            : variant === "stat"
              ? "gap-3 py-4"
              : density === "dense"
                ? "gap-4 py-4"
                : "gap-6 py-6",
          className
        )}
        {...props}
      />
    </CardContext.Provider>
  )
}

function CardHeader({
  className,
  divider,
  ...props
}: React.ComponentProps<"div"> & { divider?: boolean }) {
  const { variant, density } = React.useContext(CardContext)
  const showDivider = divider ?? variant !== "stat"

  return (
    <div
      data-slot="card-header"
      className={cn(
        "flex flex-col gap-1.5",
        variant === "flush"
          ? "px-4 py-3"
          : density === "dense" || variant === "stat"
            ? "px-4 pb-3"
            : "px-6 pb-4",
        showDivider &&
          (variant === "flush" ? "border-b bg-muted/30" : "border-b"),
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("text-base leading-tight font-semibold", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  const { variant, density } = React.useContext(CardContext)

  return (
    <div
      data-slot="card-content"
      className={cn(
        variant === "flush"
          ? "p-0"
          : variant === "stat" || density === "dense"
            ? "px-4"
            : "px-6",
        className
      )}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  const { variant, density } = React.useContext(CardContext)

  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center",
        variant === "flush"
          ? "px-4"
          : variant === "stat" || density === "dense"
            ? "px-4"
            : "px-6",
        className
      )}
      {...props}
    />
  )
}

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }
