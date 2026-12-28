import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

/** Caixa com borda e uma linha por item, dentro de uma gaveta. */
export function DrawerList({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "divide-y divide-border overflow-hidden rounded-xl border border-border bg-card/60 shadow-xs",
        className
      )}
      {...props}
    />
  )
}

/** Aparência da linha; serve ao botão e ao link. */
export const drawerListItemClassName =
  "flex h-12 w-full items-center gap-3 px-3.5 text-left text-sm font-medium transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted/60 active:bg-muted disabled:opacity-50"

/** Ícone no começo da linha. */
export function DrawerListIcon({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex size-5 shrink-0 items-center justify-center text-foreground/70 [&_svg]:size-[18px]",
        className
      )}
      {...props}
    />
  )
}
