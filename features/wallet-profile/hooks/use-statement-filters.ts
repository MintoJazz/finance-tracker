"use client";

import { useCallback, useMemo, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import { WalletProfileSearchParamsSchema } from "@/features/wallet-profile/schemas/wallet-profile-search-params.schema";

const FILTER_KEYS = ["q", "from", "to", "direction", "types", "includeReversed"] as const;

/**
 * Filtros e paginação do extrato na URL. Cada mudança faz a Server Page ler de novo;
 * `isPending` cobre a espera.
 */
export function useStatementFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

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
      const query = params.toString();
      startTransition(() => {
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    },
    [pathname, router, searchParams],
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
