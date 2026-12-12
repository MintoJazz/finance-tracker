import * as React from "react"
import { cn } from "@/lib/utils"

/** Tom visual de uma situação. Cada módulo traduz o seu vocabulário para um destes tons. */
export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral"

/** Fundo e texto da etiqueta, por tom. */
export const STATUS_PILL_CLASSES: Readonly<Record<StatusTone, string>> = {
  success: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  warning: "bg-amber-500/14 text-amber-700 dark:text-amber-400",
  danger: "bg-destructive/10 text-destructive dark:bg-destructive/20",
  info: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  neutral: "bg-muted text-muted-foreground",
}

/** Só a cor do texto, para destacar uma exceção dentro de uma linha (ex.: "Sem atividade"). */
export const STATUS_TEXT_TONE_CLASSES: Readonly<Record<StatusTone, string>> = {
  success: "text-emerald-700 dark:text-emerald-400",
  warning: "text-amber-700 dark:text-amber-400",
  danger: "text-destructive",
  info: "text-sky-700 dark:text-sky-400",
  neutral: "text-muted-foreground",
}

interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone: StatusTone
}

/** Etiqueta compacta de situação, usada na legenda da linha e no cabeçalho da gaveta. */
export function StatusPill({ tone, className, ...props }: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-[7px] py-px text-[10.5px] leading-4 font-medium whitespace-nowrap",
        STATUS_PILL_CLASSES[tone],
        className
      )}
      {...props}
    />
  )
}
