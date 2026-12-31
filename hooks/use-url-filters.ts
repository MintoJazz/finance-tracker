"use client"

import { useCallback, useMemo, useOptimistic, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import type { z } from "zod"
import { patchQuery, resolveFilters, SEARCH_PARAM } from "@/lib/url-filters"
import type { Filter, FiltersControl } from "@/types/url-filters.types"

interface UseUrlFiltersOptions<TFilters> {
  /** O mesmo schema com que a page valida os `searchParams`. */
  schema: z.ZodType<TFilters>
  /** Declaração da tela; constante fora do componente. */
  filters: readonly Filter<TFilters>[]
  /** Tela dona dos filtros, quando o endereço atual pode ser o de um drawer dela. */
  basePath?: string
  /** Roda antes de gravar (ex.: perguntar se descarta um formulário aberto). */
  guard?: (proceed: () => void) => void
  /** Parâmetros que saem a cada mudança (ex.: a página). Constante fora do componente. */
  resetParams?: readonly string[]
}

const NO_PARAMS: readonly string[] = []
const runNow = (proceed: () => void) => proceed()

export interface UseUrlFiltersReturn<TFilters> extends FiltersControl {
  values: Partial<TFilters>
  /** Grava outros parâmetros da tela (ex.: o período) pela mesma navegação; `undefined` tira. */
  patch: (changes: Partial<TFilters>) => void
  /** A lista com os filtros novos ainda está carregando. */
  isPending: boolean
}

/** Lê e grava na URL a busca e os filtros declarados pela tela. */
export function useUrlFilters<TFilters extends { q?: string }>({
  schema,
  filters,
  basePath,
  guard = runNow,
  resetParams = NO_PARAMS,
}: UseUrlFiltersOptions<TFilters>): UseUrlFiltersReturn<TFilters> {
  const router = useRouter()
  const pathname = usePathname()
  const path = basePath ?? pathname
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  // `searchParams` só muda quando o servidor responde. Até lá vale a última escolha, para a etiqueta
  // reagir na hora e uma segunda escolha não apagar a primeira.
  const [query, setQuery] = useOptimistic(searchParams.toString())

  const values = useMemo<Partial<TFilters>>(() => {
    const parsed = schema.safeParse(
      Object.fromEntries(new URLSearchParams(query))
    )
    return parsed.success ? parsed.data : {}
  }, [schema, query])

  const apply = useCallback(
    (changes: Record<string, unknown>) => {
      const changed = patchQuery(query, changes)
      if (changed === query) return
      const next = patchQuery(changed, Object.fromEntries(resetParams.map((name) => [name, undefined])))
      guard(() =>
        startTransition(() => {
          setQuery(next)
          router.replace(next ? `${path}?${next}` : path, { scroll: false })
        })
      )
    },
    [path, query, guard, resetParams, router, setQuery]
  )

  const onSearchChange = useCallback(
    (search: string | undefined) => apply({ [SEARCH_PARAM]: search }),
    [apply]
  )

  const clear = useCallback(() => {
    const names = [SEARCH_PARAM, ...filters.map(({ name }) => String(name))]
    apply(Object.fromEntries(names.map((name) => [name, undefined])))
  }, [apply, filters])

  const resolved = useMemo(
    () =>
      resolveFilters(filters, values, (name, value) =>
        apply({ [name]: value })
      ),
    [apply, filters, values]
  )

  const search = values.q
  const activeCount = resolved.filter(({ isActive }) => isActive).length

  return {
    values,
    patch: apply,
    search,
    onSearchChange,
    filters: resolved,
    activeCount,
    hasAny: Boolean(search) || activeCount > 0,
    clear,
    isPending,
  }
}
