"use client";

import { WalletSummary } from "@/modules/wallets/models/wallet.schema";
import { Page } from "@/types/pagination.types";
import { MobileWalletOverviewProps } from "../types";
import { useOverviewFilters } from "@/hooks/use-overview-filters";
import { useCrudModals } from "@/hooks/use-crud-modals";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { getWalletsAction } from "@/modules/wallets/ui/actions/get-wallets.action";
import { toast } from "@/components/ui/toast";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";

import { archiveWalletAction } from "@/modules/wallets/ui/actions/archive-wallet.action";

const ARCHIVE_MESSAGES: ConfirmActionMessages<WalletSummary> = {
    successTitle: "Carteira arquivada",
    successDescription: (item) => `A carteira "${item.name}" foi arquivada com sucesso.`,
    errorTitle: "Erro ao arquivar carteira",
};

export function useMobileWalletOverview(data: Page<WalletSummary>): MobileWalletOverviewProps {
    const { debouncedSearch, filterContext } = useOverviewFilters();
    const { onAddClick, onView, onEdit } = useCrudModals<WalletSummary>();

    const { 
        items,
        total,
        hasMore,
        isLoadingMore,
        loadMore,
        sentinelRef
    } = useInfiniteScroll({
        data,
        fetchNextPage: async (pageRequest) => {
            const result = await getWalletsAction({
                pageRequest,
                filter: {
                    search: debouncedSearch || undefined,
                },
            });

            if (!result.success || !result.data) {
                const errorMsg = result.error ?? "Erro ao carregar carteiras";
                console.error("[useMobileWalletOverview] Falha ao carregar mais carteiras:", errorMsg);
                toast.add({
                    type: "error",
                    title: "Erro ao carregar carteiras",
                    description: errorMsg,
                    priority: "high",
                });
                return null;
            }

            return result.data;
        },
    });

    const { context: archiveContext, open: onArchive } = useConfirmAction<WalletSummary>({
        action: (wallet) => archiveWalletAction({ id: wallet.id }),
        messages: ARCHIVE_MESSAGES,
    });

    const actionsMenuContext = {
        onView,
        onEdit,
        onArchive,
    };

    return {
        items,
        total,
        hasMore,
        isLoadingMore,
        loadMore,
        sentinelRef,
        actionsMenuContext,
        filterContext,
        onAddClick,
        archiveContext,
    };
}
