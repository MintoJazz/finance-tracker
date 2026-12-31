"use client";

import { useCallback, useMemo, useOptimistic, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUnsavedGuard } from "@/components/side-drawer";
import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import { WalletProfileSearchParamsSchema } from "@/features/wallet-profile/schemas/wallet-profile-search-params.schema";

const FILTER_KEYS = ["q", "from", "to", "direction", "types", "includeReversed"] as const;

/**
 * Filtros e paginação do extrato na URL. Cada mudança faz a Server Page ler de novo;
 * `isPending` cobre a espera.
 */
export function useStatementFilters({ basePath }: { basePath: string }) {
  const router = useRouter();
  const guard = useUnsavedGuard();
  const urlParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  // A URL só muda quando o servidor responde. Até lá vale a última escolha, para a etiqueta reagir na hora
  // e uma segunda escolha não apagar a primeira.
  const [query, setQuery] = useOptimistic(urlParams.toString());
  const searchParams = useMemo(() => new URLSearchParams(query), [query]);

  const filters = useMemo<Partial<MovementEntryFilters>>(() => {
    const parsed = WalletProfileSearchParamsSchema.safeParse(Object.fromEntries(searchParams));
    return parsed.success ? parsed.data.filter : {};
  }, [searchParams]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.q) count++;
    if (filters.from) count++;
    if (filters.to) count++;
    if (filters.direction) count++;
    if (filters.types) count += filters.types.length;
    if (filters.includeReversed) count++;
    return count;
  }, [filters]);

  const navigate = useCallback(
    (change: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      change(params);
      const next = params.toString();
      // Grava na página, não no endereço do drawer aberto sobre ela.
      guard(() =>
        startTransition(() => {
          setQuery(next);
          router.replace(next ? `${basePath}?${next}` : basePath, { scroll: false });
        }),
      );
    },
    [basePath, guard, router, searchParams, setQuery],
  );

  const applyFilters = useCallback(
    (updates: Partial<MovementEntryFilters>) => {
      navigate((params) => {
        // Sempre volta à primeira página ao mudar filtros
        params.delete("page");
        for (const key of FILTER_KEYS) {
          if (!(key in updates)) continue;
          const value = updates[key];
          const text = Array.isArray(value) ? value.join(",") : String(value || "").trim();
          if (text) params.set(key, text);
          else params.delete(key);
        }
      });
    },
    [navigate],
  );

  const clearFilters = useCallback(() => {
    navigate((params) => {
      for (const key of FILTER_KEYS) params.delete(key);
      params.delete("page");
    });
  }, [navigate]);

  const paginationContext = useMemo(
    () => ({
      setPage: (pageIndex: number) => navigate((params) => params.set("page", String(pageIndex + 1))),
      setPageSize: (size: number) =>
        navigate((params) => {
          params.set("pageSize", String(size));
          params.set("page", "1");
        }),
    }),
    [navigate],
  );

  return { filters, activeFilterCount, applyFilters, clearFilters, paginationContext, isPending };
}
