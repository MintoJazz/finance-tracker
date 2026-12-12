import * as React from "react"
import { cn } from "@/lib/utils"

export { MobileListRow, type MobileListRowProps } from "./row"

/** Contêiner da lista mobile: as linhas trazem o próprio divisor. */
export function MobileList({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("w-full border-y border-border", className)} {...props} />
}

/** Cabeçalho de um grupo de linhas (ex.: o dia). Tira a informação repetida de cada linha. */
export function MobileListSection({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "border-b border-border bg-muted/30 px-3 pt-2 pb-1 text-[11px] text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}
