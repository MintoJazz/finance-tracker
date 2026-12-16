"use client";

import { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { Page } from "@/types/pagination.types";
import { WalletOverviewProps } from "../types";
import { useOverviewFilters } from "@/hooks/use-overview-filters";
import { useCrudModals } from "@/hooks/use-crud-modals";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import { archiveWalletAction } from "@/features/archive-wallet/actions/archive-wallet.action";

const ARCHIVE_MESSAGES: ConfirmActionMessages<WalletSummary> = {
    successTitle: "Carteira arquivada",
    successDescription: (item) => `A carteira "${item.name}" foi arquivada com sucesso.`,
    errorTitle: "Erro ao arquivar carteira",
};

export function useWalletOverview(data: Page<WalletSummary>): WalletOverviewProps {
    const { filterContext } = useOverviewFilters();
    const { onAddClick, onView, onEdit } = useCrudModals<WalletSummary>();
    const { paginationContext } = usePaginationQueryParams();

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
        data,
        onAddClick,
        actionsMenuContext,
        filterContext,
        paginationContext,
        archiveContext,
    };
}