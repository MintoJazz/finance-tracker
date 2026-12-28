import * as React from "react"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------------------------------------
 * Resumo com progresso
 * ----------------------------------------------------------------------------------------------*/

export interface ProgressSummarySide {
  label: string
  value: React.ReactNode
}

export interface ProgressSummaryProps {
  start: ProgressSummarySide
  end: ProgressSummarySide
  /** De 0 a 100. */
  percent: number
  tone?: "primary" | "success"
  /** O resto da barra também conta (ex.: receber × pagar), em vez de ser o que falta. */
  restTone?: "danger"
}

/** Dois extremos e uma barra entre eles (ex.: usado/limite, pago/em aberto). */
export function ProgressSummary({ start, end, percent, tone = "primary", restTone }: ProgressSummaryProps) {
  const width = Math.min(100, Math.max(0, percent))

  return (
    <div className="px-3 py-2.5">
      <div className="flex justify-between text-[11px] text-muted-foreground">
        <span>{start.label}</span>
        <span>{end.label}</span>
      </div>
      <div
        className={cn("my-2.5 h-1 overflow-hidden rounded-full", restTone === "danger" ? "bg-rose-500" : "bg-border")}
        aria-hidden
      >
        <div
          className={cn(
            "h-1 rounded-full",
            tone === "success" ? "bg-emerald-500" : "bg-primary"
          )}
          style={{ width: `${width}%` }}
        />
      </div>
      <div className="flex justify-between font-mono text-[12.5px] tabular-nums">
        <span>{start.value}</span>
        <span>{end.value}</span>
      </div>
    </div>
  )
}

/** Percentual seguro para a barra: 0 quando o total é zero. */
export function toPercent(part: number, total: number): number {
  if (total <= 0) return 0
  return (part / total) * 100
}
