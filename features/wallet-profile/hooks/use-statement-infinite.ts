"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import type { MovementStatement } from "@/domain/movements/models/movement-list-item.schema";
import { listWalletStatementEntriesAction } from "@/features/wallet-profile/actions/list-wallet-statement-entries.action";

interface Appended {
  /** Primeira página a que as demais pertencem; quando ela muda, são descartadas. */
  base: MovementStatement | null;
  pages: MovementStatement["page"][];
}

/**
 * Rolagem infinita: a primeira página vem da Server Page (e muda com os filtros);
 * só as seguintes são buscadas aqui.
 */
export function useStatementInfinite(
  walletId: number,
  filters: Partial<MovementEntryFilters>,
  initial: MovementStatement | null,
) {
  const [appended, setAppended] = useState<Appended>({ base: initial, pages: [] });
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const inFlightRef = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const pages = appended.base === initial ? appended.pages : [];
  const items = initial ? [initial.page, ...pages].flatMap((page) => page.data) : [];
  const last = pages.at(-1) ?? initial?.page;
  const total = last?.total ?? 0;
  const hasMore = Boolean(last && last.pageIndex < last.pageCount - 1 && items.length < total);
  const nextPage = (last?.pageIndex ?? 0) + 2; // 1-indexado
  const pageSize = initial?.page.pageSize ?? 10;

  const loadMore = useCallback(async () => {
    if (inFlightRef.current || !hasMore) return;
    inFlightRef.current = true;
    setIsLoadingMore(true);
    try {
      const result = await listWalletStatementEntriesAction({
        walletId,
        pageRequest: { page: nextPage, pageSize },
        filter: filters,
      });
      if (result.success && result.data) {
        const { page } = result.data;
        setAppended((previous) => ({
          base: initial,
          pages: [...(previous.base === initial ? previous.pages : []), page],
        }));
      }
    } catch (error) {
      console.error("[useStatementInfinite] Erro ao carregar mais:", error);
    } finally {
      inFlightRef.current = false;
      setIsLoadingMore(false);
    }
  }, [walletId, filters, initial, hasMore, nextPage, pageSize]);

  const sentinelRef = useCallback(
    (node: HTMLDivElement | null) => {
      observerRef.current?.disconnect();
      if (!node) return;
      observerRef.current = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) void loadMore();
        },
        { threshold: 0.1, rootMargin: "150px" },
      );
      observerRef.current.observe(node);
    },
    [loadMore],
  );

  useEffect(() => () => observerRef.current?.disconnect(), []);

  return { items, total, hasMore, isLoadingMore, sentinelRef };
}
