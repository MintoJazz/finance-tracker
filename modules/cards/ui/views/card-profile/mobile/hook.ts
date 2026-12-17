"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { cardHref } from "@/lib/routes";
import { useModalHref } from "@/hooks/use-modal-href";
import { CardProfileInput, CardProfileMobileProps } from "../types";
import { useCardProfileData } from "../hooks/use-card-profile-data";
import { INVOICE_SUMMARY_LABELS } from "../invoice-summary-labels";
import { useCycleStatementMobile } from "@/modules/cards/ui/views/cycle-statement/mobile/hook";
import { CardSummary } from "@/modules/cards/models/card.schema";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import { CardActionContext } from "@/modules/cards/ui/components/card-actions-drawer";
import { useBreadcrumbLabel } from "@/components/header";
import { archiveCardAction } from "@/modules/cards/ui/actions/archive-card.action";
import { restoreCardAction } from "@/modules/cards/ui/actions/restore-card.action";

const ARCHIVE_MESSAGES: ConfirmActionMessages<CardSummary> = {
    successTitle: "Cartão arquivado",
    successDescription: (item) => `O cartão "${item.name}" foi arquivado com sucesso.`,
    errorTitle: "Erro ao arquivar cartão",
};

const RESTORE_MESSAGES: ConfirmActionMessages<CardSummary> = {
    successTitle: "Cartão desarquivado",
    successDescription: (item) => `O cartão "${item.name}" foi desarquivado com sucesso.`,
    errorTitle: "Erro ao desarquivar cartão",
};

export function useCardProfileMobile({
    cardId,
    profile: initialProfile,
    initialDetail,
    initialMovements,
    range,
}: CardProfileInput): CardProfileMobileProps {
    const router = useRouter();
    const searchParams = useSearchParams();
    const modalHref = useModalHref();
    const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState<boolean>(false);

    // 1. Busca isolada do perfil do cartão (hidratado via SSR)
    const {
        profile,
        isLoadingProfile,
        profileError,
        reloadProfile,
    } = useCardProfileData(cardId, initialProfile);

    useBreadcrumbLabel("cardProfile", profile?.name);

    // 2. Extrai range ativo a partir da URL se presente
    const urlFrom = searchParams.get("from");
    const urlTo = searchParams.get("to");
    const effectiveRange = useMemo(() => {
        if (urlFrom && urlTo) return { from: urlFrom, to: urlTo };
        return range;
    }, [urlFrom, urlTo, range]);

    // 3. Extrato e ciclo genéricos via CycleStatement
    const statementProps = useCycleStatementMobile({
        balanceId: cardId,
        range: effectiveRange,
        summaryLabels: INVOICE_SUMMARY_LABELS,
        initialDetail,
        initialMovements,
        onOpenFilters: () => setIsFilterDrawerOpen(true),
    });

    // 4. Modais de Arquivamento e Restauração

    const { context: archiveContext, open: onArchive } = useConfirmAction<CardSummary>({
        action: (card) => archiveCardAction({ id: card.id }),
        messages: ARCHIVE_MESSAGES,
        onSuccess: reloadProfile,
    });
    const { context: restoreContext, open: onRestore } = useConfirmAction<CardSummary>({
        action: (card) => restoreCardAction({ id: card.id }),
        messages: RESTORE_MESSAGES,
        onSuccess: reloadProfile,
    });

    // 5. Contexto de ações rápidas
    const cardActionsContext = useMemo<CardActionContext>(
        () => ({
            onEdit: (c) => router.push(`${cardHref(c.id)}/edit`),
            onAdjustLimit: (c) => router.push(modalHref(`${cardHref(c.id)}/adjust-limit`)),
            onAdjustDeadlines: (c) => router.push(modalHref(`${cardHref(c.id)}/adjust-deadlines`)),
            onArchive,
            onRestore,
        }),
        [router, modalHref, onArchive, onRestore]
    );

    return {
        profile,
        isLoadingProfile,
        profileError,
        reloadProfile,
        cardActionsContext,
        archiveContext,
        restoreContext,
        statementProps,
        isFilterDrawerOpen,
        setIsFilterDrawerOpen,
        filters: statementProps.filters,
        applyFilters: statementProps.applyFilters,
        clearFilters: statementProps.clearFilters,
    };
}
