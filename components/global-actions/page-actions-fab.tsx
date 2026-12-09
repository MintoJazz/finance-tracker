"use client"

import * as React from "react"
import { ChevronUp } from "lucide-react"
import { useScrollCollapse } from "@/hooks/use-scroll-collapse"
import { cn } from "@/lib/utils"

export interface PageActionsFabProps
  extends React.ComponentProps<"button"> {
  open?: boolean
}

export function PageActionsFab({
  open = false,
  className,
  onClick,
  onFocus,
  ...props
}: PageActionsFabProps) {
  const { collapsed, expand } = useScrollCollapse({ enabled: !open })
  const isDrawerOpen =
    open ||
    props["aria-expanded"] === true ||
    props["aria-expanded"] === "true"
  const isExpanded = isDrawerOpen || !collapsed

  return (
    <button
      type="button"
      data-slot="page-actions-fab"
      data-collapsed={!isExpanded ? "" : undefined}
      {...props}
      aria-label={props["aria-label"] ?? "Ações da página"}
      aria-expanded={props["aria-expanded"] ?? open}
      onClick={(event) => {
        expand()
        onClick?.(event)
      }}
      onFocus={(event) => {
        expand()
        onFocus?.(event)
      }}
      className={cn(
        "fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-40",
        "inline-flex h-12 min-w-12 items-center rounded-full py-1 pr-1 select-none",
        isExpanded ? "pl-5" : "pl-1",
        "border border-border bg-card/85 text-card-foreground shadow-sm backdrop-blur-md hover:bg-card/95",
        "transition-colors motion-safe:transition-[transform,padding,opacity,background-color] motion-safe:duration-200 motion-safe:ease-out motion-safe:active:scale-95",
        "outline-none focus-visible:ring-2 focus-visible:ring-foreground/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:focus-visible:ring-ring forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2",
        isDrawerOpen && "pointer-events-none opacity-0",
        className
      )}
    >
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap",
          "motion-safe:transition-[max-width,opacity] motion-safe:duration-200 motion-safe:ease-out",
          isExpanded ? "max-w-24 opacity-100" : "max-w-0 opacity-0"
        )}
      >
        <span className="pr-3 text-sm font-medium text-card-foreground/90">
          Ações
        </span>
      </span>
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
      >
        <ChevronUp className="size-5" aria-hidden="true" />
      </span>
    </button>
  )
}
