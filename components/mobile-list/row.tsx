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
  /** Marcada ou não, numa lista em modo de seleção; ausente fora dele. */
  selected?: boolean
  /** Item fora de uso (arquivado, inativo, quitado): a linha perde contraste. */
  dimmed?: boolean
  onSelect?: () => void
  /** Toque só no avatar. Sem ele, o avatar faz parte do toque da linha. */
  onSelectMedia?: () => void
  /** O que o toque no avatar faz, para leitores de tela. */
  mediaLabel?: string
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
  selected,
  dimmed = false,
  onSelect,
  onSelectMedia,
  mediaLabel,
  className,
}: MobileListRowProps) {
  const interactive = Boolean(onSelect)
  const width = progress == null ? null : Math.min(100, Math.max(0, progress))

  const interactionProps: React.HTMLAttributes<HTMLDivElement> = interactive
    ? {
        role: "button",
        tabIndex: 0,
        "aria-pressed": selected,
        onClick: (e) => {
          if (!e.currentTarget.contains(e.target as Node)) return
          onSelect?.()
        },
        onKeyDown: (e) => {
          if (e.target !== e.currentTarget) return
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onSelect?.()
          }
        },
      }
    : {}
  const interactiveClasses =
    interactive &&
    "cursor-pointer transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"

  const content = (
    <>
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
    </>
  )

  return (
    <div
      data-selected={selected || undefined}
      {...(onSelectMedia ? {} : interactionProps)}
      className={cn(
        "relative flex border-b border-border last:border-b-0",
        "data-selected:bg-muted",
        !onSelectMedia && ["items-start gap-2.5 px-3 py-2.5", interactiveClasses],
        dimmed && "opacity-70",
        className
      )}
    >
      {onSelectMedia ? (
        // Dois alvos lado a lado: um botão dentro do outro não chega aos leitores de tela.
        <>
          <button
            type="button"
            aria-label={mediaLabel}
            onClick={onSelectMedia}
            className="flex shrink-0 cursor-pointer items-start py-2.5 pr-2.5 pl-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
          >
            {media}
          </button>
          <div
            {...interactionProps}
            className={cn("flex min-w-0 flex-1 items-start gap-2.5 py-2.5 pr-3", interactiveClasses)}
          >
            {content}
          </div>
        </>
      ) : (
        <>
          {media && <div className="shrink-0">{media}</div>}
          {content}
        </>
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
