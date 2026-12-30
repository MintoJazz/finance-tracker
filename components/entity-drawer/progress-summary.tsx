import * as React from "react"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------------------------------------
 * Resumo com progresso
 * ----------------------------------------------------------------------------------------------*/

export interface ProgressSummarySide {
  label: string
  value: React.ReactNode
}

export interface ProgressBarProps {
  /** De 0 a 100. */
  percent: number
  tone?: "primary" | "success" | "danger"
  /** O resto da barra também conta (ex.: receber × pagar), em vez de ser o que falta. */
  restTone?: "danger"
  className?: string
}

const BAR_TONES = { primary: "bg-primary", success: "bg-emerald-500", danger: "bg-destructive" } as const

/** A barra fina, sozinha, para quem põe os valores em outro lugar. */
export function ProgressBar({ percent, tone = "primary", restTone, className }: ProgressBarProps) {
  const width = Math.min(100, Math.max(0, percent))

  return (
    <div
      className={cn("h-1 overflow-hidden rounded-full", restTone === "danger" ? "bg-rose-500" : "bg-border", className)}
      aria-hidden
    >
      <div className={cn("h-1 rounded-full", BAR_TONES[tone])} style={{ width: `${width}%` }} />
    </div>
  )
}

export interface ProgressSummaryProps extends Omit<ProgressBarProps, "className"> {
  start: ProgressSummarySide
  end: ProgressSummarySide
}

/** Dois extremos e uma barra entre eles (ex.: usado/limite, pago/em aberto). */
export function ProgressSummary({ start, end, ...bar }: ProgressSummaryProps) {
  return (
    <div className="px-3 py-2.5">
      <div className="flex justify-between text-[11px] text-muted-foreground">
        <span>{start.label}</span>
        <span>{end.label}</span>
      </div>
      <ProgressBar {...bar} className="my-2.5" />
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
