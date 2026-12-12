"use client"

import * as React from "react"
import { DrawerTitle } from "@/components/ui/drawer"
import { cn } from "@/lib/utils"

/**
 * Cabeçalho padrão da gaveta do item: uma coluna centralizada, como um comprovante.
 * De cima para baixo: `Leading`, `Title`, `Value`, `Meta` (com `Context` e `Badge`).
 * Sem ações dentro do cabeçalho.
 */
function DrawerHeaderRoot({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="entity-drawer-header"
      // 6px entre as partes; com o gap da gaveta (12px), 16px até a primeira seção.
      className={cn("mb-1 flex flex-col items-center gap-1.5 text-center", className)}
      {...props}
    />
  )
}

/** Imagem do item, a mesma da linha tocada: avatar de 48px (`size-12`, raio de 12px, ícone de 24px). */
function DrawerHeaderLeading({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex shrink-0 justify-center", className)} {...props} />
}

/** Nome completo, em até duas linhas equilibradas; nunca cortado na primeira. */
function DrawerHeaderTitle({ className, ...props }: React.ComponentProps<typeof DrawerTitle>) {
  return (
    <DrawerTitle
      className={cn(
        "mt-1 line-clamp-2 max-w-full text-[15px] leading-[1.35] font-medium text-balance break-words text-foreground",
        className
      )}
      {...props}
    />
  )
}

export type DrawerHeaderValueTone = "success" | "danger" | "neutral" | "muted"

const VALUE_TONE_CLASSES: Readonly<Record<DrawerHeaderValueTone, string>> = {
  success: "text-emerald-600 dark:text-emerald-400",
  danger: "text-rose-600 dark:text-rose-400",
  neutral: "text-foreground",
  muted: "text-muted-foreground",
}

/** Acima disto (ex.: "R$ 12.437.785,00") o valor desce para 18px em vez de quebrar ou cortar. */
const LONG_VALUE_LENGTH = 15

function textLength(node: React.ReactNode): number {
  if (typeof node === "string" || typeof node === "number") return String(node).length
  if (Array.isArray(node)) return node.reduce<number>((sum, child) => sum + textLength(child), 0)
  return 0
}

interface DrawerHeaderValueProps extends React.HTMLAttributes<HTMLParagraphElement> {
  /** Receita ou saldo positivo = `success`; despesa = `danger`; o resto = `neutral`; fora de uso = `muted`. */
  tone?: DrawerHeaderValueTone
}

/** Valor principal, em destaque. Texto já formatado (`formatMoney`), para caber sem quebrar. */
function DrawerHeaderValue({ tone = "neutral", className, children, ...props }: DrawerHeaderValueProps) {
  const long = textLength(children) > LONG_VALUE_LENGTH

  return (
    <p
      className={cn(
        "font-mono font-medium whitespace-nowrap tabular-nums",
        long ? "text-[18px]" : "text-[20px]",
        VALUE_TONE_CLASSES[tone],
        className
      )}
      {...props}
    >
      {children}
    </p>
  )
}

/** Linha do contexto e da situação: quebra centralizada, sem sobrepor. */
function DrawerHeaderMeta({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex max-w-full flex-wrap items-center justify-center gap-1.5", className)}
      {...props}
    />
  )
}

/** O que o valor significa, no vocabulário da tela (ex.: "Disponível", "Mensal · Dia 25"). */
function DrawerHeaderContext({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("text-xs text-muted-foreground", className)} {...props} />
}

/** Situação opcional, depois do contexto (ex.: `StatusPill`). */
function DrawerHeaderBadge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex", className)} {...props} />
}

export const DrawerHeader = Object.assign(DrawerHeaderRoot, {
  Leading: DrawerHeaderLeading,
  Title: DrawerHeaderTitle,
  Value: DrawerHeaderValue,
  Meta: DrawerHeaderMeta,
  Context: DrawerHeaderContext,
  Badge: DrawerHeaderBadge,
})
