"use client";

import { CardSummary } from "@/domain/cards/models/card.schema";
import { Page } from "@/types/pagination.types";
import { CardOverviewProps } from "../types";
import { useOverviewFilters } from "@/hooks/use-overview-filters";
import { useCrudModals } from "@/hooks/use-crud-modals";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import { archiveCardAction } from "@/features/archive-card/actions/archive-card.action";

const ARCHIVE_MESSAGES: ConfirmActionMessages<CardSummary> = {
    successTitle: "Cartão arquivado",
    successDescription: (item) => `O cartão "${item.name}" foi arquivado com sucesso.`,
    errorTitle: "Erro ao arquivar cartão",
};

export function useCardOverview(data: Page<CardSummary>): CardOverviewProps {
    const { filterContext } = useOverviewFilters();
    const { onAddClick, onView, onEdit } = useCrudModals<CardSummary>();
    const { paginationContext } = usePaginationQueryParams();

    const { context: archiveContext, open: onArchive } = useConfirmAction<CardSummary>({
        action: (card) => archiveCardAction({ id: card.id }),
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