import * as React from "react"
import { cn } from "@/lib/utils"

export interface MobileListRowProps {
  /** Avatar de 32px (`size-8`). */
  media?: React.ReactNode
  title: React.ReactNode
  /** Texto completo do título, para quando ele for cortado. */
  titleHint?: string
  /** Segunda linha à esquerda: a informação que gera ação (vencimento, destino, atividade). */
  meta?: React.ReactNode
  /** Valor principal, à direita. Uma linha só (DIR-UX-011). */
  value?: React.ReactNode
  /** Segunda linha à direita: etiqueta de situação ou legenda curta. */
  caption?: React.ReactNode
  /** Barra de 2px na borda inferior, de 0 a 100. Não ocupa altura. */
  progress?: number | null
  selected?: boolean
  /** Item fora de uso (arquivado, inativo, quitado): a linha perde contraste. */
  dimmed?: boolean
  onSelect?: () => void
  className?: string
}

/**
 * Linha da lista mobile em duas linhas e quatro posições: título e meta à esquerda,
 * valor e legenda à direita. O resto do item fica no resumo da gaveta.
 */
export function MobileListRow({
  media,
  title,
  titleHint,
  meta,
  value,
  caption,
  progress,
  selected = false,
  dimmed = false,
  onSelect,
  className,
}: MobileListRowProps) {
  const interactive = Boolean(onSelect)
  const width = progress == null ? null : Math.min(100, Math.max(0, progress))

  return (
    <div
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      data-selected={selected || undefined}
      onClick={
        interactive
          ? (e) => {
              if (!e.currentTarget.contains(e.target as Node)) return
              onSelect?.()
            }
          : undefined
      }
      onKeyDown={
        interactive
          ? (e) => {
              if (e.target !== e.currentTarget) return
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onSelect?.()
              }
            }
          : undefined
      }
      className={cn(
        "relative flex items-start gap-2.5 border-b border-border px-3 py-2.5 last:border-b-0",
        "data-selected:bg-muted",
        interactive &&
          "cursor-pointer transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none",
        dimmed && "opacity-70",
        className
      )}
    >
      {media && <div className="shrink-0">{media}</div>}

      <div className="min-w-0 flex-1">
        <div
          className="truncate text-[13px] font-medium text-foreground"
          title={titleHint ?? (typeof title === "string" ? title : undefined)}
        >
          {title}
        </div>
        {meta && (
          <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{meta}</div>
        )}
      </div>

      {(value || caption) && (
        <div className="shrink-0 text-right">
          {value && (
            <div className="font-mono text-[12.5px] whitespace-nowrap tabular-nums">{value}</div>
          )}
          {caption && (
            <div className="mt-[3px] flex justify-end text-[11px] whitespace-nowrap text-muted-foreground">
              {caption}
            </div>
          )}
        </div>
      )}

      {width !== null && (
        <div
          aria-hidden
          className={cn("absolute right-3 bottom-0 h-0.5 bg-border", media ? "left-[54px]" : "left-3")}
        >
          <div className="h-full bg-primary" style={{ width: `${width}%` }} />
        </div>
      )}
    </div>
  )
}
