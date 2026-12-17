"use client";

import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Page, PageRequest } from "@/types/pagination.types";
import { listWalletStatementEntriesAction } from "@/features/wallet-profile/actions/list-wallet-statement-entries.action";
import type {
    MovementListItem,
    MovementStatement,
    MovementTypeOption,
} from "@/domain/movements/models/movement-list-item.schema";

export interface UseWalletMovementsPaginatedReturn {
    data: Page<MovementListItem> | null;
    typeOptions: MovementTypeOption[];
    isLoading: boolean;
    error: string | null;
    reload: () => Promise<void>;
    paginationContext: {
        setPage: (pageIndex: number) => void;
        setPageSize: (size: number) => void;
    };
}

export function useWalletMovementsPaginated(
    walletId: number,
    filters: Partial<MovementEntryFilters>,
    initialData?: MovementStatement | null
): UseWalletMovementsPaginatedReturn {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const rawPage = Number(searchParams.get("page"));
    const rawPageSize = Number(searchParams.get("pageSize"));
    const page = !Number.isNaN(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
    const pageSize = !Number.isNaN(rawPageSize) && rawPageSize > 0 ? Math.floor(rawPageSize) : 10;

    const [data, setData] = useState<Page<MovementListItem> | null>(initialData?.page ?? null);
    const [typeOptions, setTypeOptions] = useState<MovementTypeOption[]>(
        initialData?.typeOptions ?? []
    );
    const [isLoading, setIsLoading] = useState<boolean>(!initialData);
    const [error, setError] = useState<string | null>(null);
    const hasMountedRef = useRef(false);

    const loadData = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const pageRequest: PageRequest = { page, pageSize };
            const result = await listWalletStatementEntriesAction({
                walletId,
                pageRequest,
                filter: filters,
            });

            if (!result.success || !result.data) {
                setError(result.error ?? "Erro ao carregar movimentações.");
                setData(null);
            } else {
                setData(result.data.page);
                setTypeOptions(result.data.typeOptions);
                setError(null);
            }
        } catch (err) {
            console.error("[useWalletMovementsPaginated] Erro crítico:", err);
            setError("Erro inesperado ao carregar movimentações.");
            setData(null);
        } finally {
            setIsLoading(false);
        }
    }, [walletId, page, pageSize, filters]);

    const hasActiveFilters = Boolean(
        filters.q ||
        filters.from ||
        filters.to ||
        filters.direction ||
        (filters.types && filters.types.length > 0) ||
        filters.includeReversed
    );

    useEffect(() => {
        if (!hasMountedRef.current) {
            hasMountedRef.current = true;
            if (initialData && page === 1 && !hasActiveFilters) {
                return;
            }
        }
        void loadData();
    }, [loadData, initialData, page, hasActiveFilters]);

    const setPage = useCallback(
        (pageIndex: number) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set("page", String(pageIndex + 1));
            const qs = params.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        },
        [pathname, router, searchParams]
    );

    const setPageSize = useCallback(
        (size: number) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set("pageSize", String(size));
            params.set("page", "1");
            const qs = params.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        },
        [pathname, router, searchParams]
    );

    return {
        data,
        typeOptions,
        isLoading,
        error,
        reload: loadData,
        paginationContext: {
            setPage,
            setPageSize,
        },
    };
}

export interface UseWalletMovementsInfiniteReturn {
    items: MovementListItem[];
    typeOptions: MovementTypeOption[];
    total: number;
    hasMore: boolean;
    isLoading: boolean;
    isLoadingMore: boolean;
    error: string | null;
    reload: () => Promise<void>;
    loadMore: () => Promise<void>;
    sentinelRef: (node: HTMLDivElement | null) => void;
}

export function useWalletMovementsInfinite(
    walletId: number,
    filters: Partial<MovementEntryFilters>,
    pageSize = 10,
    initialData?: MovementStatement | null
): UseWalletMovementsInfiniteReturn {
    const [items, setItems] = useState<MovementListItem[]>(initialData?.page.data ?? []);
    const [typeOptions, setTypeOptions] = useState<MovementTypeOption[]>(
        initialData?.typeOptions ?? []
    );
    const [pageIndex, setPageIndex] = useState<number>(initialData?.page.pageIndex ?? 0);
    const [pageCount, setPageCount] = useState<number>(initialData?.page.pageCount ?? 1);
    const [total, setTotal] = useState<number>(initialData?.page.total ?? 0);
    const [isLoading, setIsLoading] = useState<boolean>(!initialData);
    const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const hasMountedRef = useRef(false);

    const hasMore = pageIndex < pageCount - 1 && items.length < total;

    // Carga inicial e re-fetch quando filtros ou walletId mudam
    const loadInitial = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await listWalletStatementEntriesAction({
                walletId,
                pageRequest: { page: 1, pageSize },
                filter: filters,
            });

            if (!result.success || !result.data) {
                setError(result.error ?? "Erro ao carregar movimentações.");
                setItems([]);
                setTotal(0);
                setPageIndex(0);
                setPageCount(1);
            } else {
                const { page, typeOptions: options } = result.data;
                setItems(page.data);
                setTypeOptions(options);
                setTotal(page.total);
                setPageIndex(page.pageIndex);
                setPageCount(page.pageCount);
                setError(null);
            }
        } catch (err) {
            console.error("[useWalletMovementsInfinite] Erro inicial:", err);
            setError("Erro inesperado ao carregar movimentações.");
            setItems([]);
        } finally {
            setIsLoading(false);
        }
    }, [walletId, filters, pageSize]);

    useEffect(() => {
        if (!hasMountedRef.current) {
            hasMountedRef.current = true;
            if (initialData) {
                return;
            }
        }
        void loadInitial();
    }, [loadInitial, initialData]);

    // Carregamento de mais páginas no scroll infinito
    const loadMore = useCallback(async () => {
        if (isLoadingMore || !hasMore || isLoading) return;

        setIsLoadingMore(true);
        const nextPage = pageIndex + 2; // 1-indexado

        try {
            const result = await listWalletStatementEntriesAction({
                walletId,
                pageRequest: { page: nextPage, pageSize },
                filter: filters,
            });

            if (result.success && result.data) {
                const { page } = result.data;
                setItems((prev) => [...prev, ...page.data]);
                setPageIndex(page.pageIndex);
                setPageCount(page.pageCount);
                setTotal(page.total);
            }
        } catch (err) {
            console.error("[useWalletMovementsInfinite] Erro ao carregar mais:", err);
        } finally {
            setIsLoadingMore(false);
        }
    }, [isLoadingMore, hasMore, isLoading, pageIndex, pageSize, walletId, filters]);

    const observerRef = useRef<IntersectionObserver | null>(null);

    const sentinelRef = useCallback(
        (node: HTMLDivElement | null) => {
            if (observerRef.current) {
                observerRef.current.disconnect();
            }

            if (!node) return;

            observerRef.current = new IntersectionObserver(
                (entries) => {
                    if (entries[0]?.isIntersecting) {
                        void loadMore();
                    }
                },
                { threshold: 0.1, rootMargin: "150px" }
            );

            observerRef.current.observe(node);
        },
        [loadMore]
    );

    useEffect(() => {
        return () => {
            if (observerRef.current) {
                observerRef.current.disconnect();
            }
        };
    }, []);

    return {
        items,
        typeOptions,
        total,
        hasMore,
        isLoading,
        isLoadingMore,
        error,
        reload: loadInitial,
        loadMore,
        sentinelRef,
    };
}
