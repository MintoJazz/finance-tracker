"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { walletHref } from "@/lib/routes";
import { WalletProfileInput, WalletProfileDesktopProps } from "../types";
import { useWalletProfileData } from "../hooks/use-wallet-profile-data";
import {
    useWalletMovementFilters,
    useWalletMovementsPaginated,
    type StatementItemActionContext,
} from "@/modules/movements/ui";
import { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import { archiveWalletAction } from "@/features/archive-wallet/actions/archive-wallet.action";
import { restoreWalletAction } from "@/features/restore-wallet/actions/restore-wallet.action";
import { useBreadcrumbLabel } from "@/components/header";
import { WalletActionContext } from "../../../components/wallet-actions-drawer";

const ARCHIVE_MESSAGES: ConfirmActionMessages<WalletSummary> = {
    successTitle: "Carteira arquivada",
    successDescription: (item) => `A carteira "${item.name}" foi arquivada com sucesso.`,
    errorTitle: "Erro ao arquivar carteira",
};

const RESTORE_MESSAGES: ConfirmActionMessages<WalletSummary> = {
    successTitle: "Carteira desarquivada",
    successDescription: (item) => `A carteira "${item.name}" foi desarquivada com sucesso.`,
    errorTitle: "Erro ao desarquivar carteira",
};

export function useWalletProfileDesktop({
    walletId,
    profile: initialProfile,
    initialMovements,
}: WalletProfileInput): WalletProfileDesktopProps {
    const router = useRouter();

    // 1. Busca isolada dos dados do perfil da carteira (hidratado via SSR)
    const {
        profile,
        isLoadingProfile,
        profileError,
        reloadProfile,
    } = useWalletProfileData(walletId, initialProfile);

    useBreadcrumbLabel("walletProfile", profile?.name);

    // 2. Filtros sincronizados com a URL
    const {
        filters,
        activeFilterCount,
        applyFilters,
        clearFilters,
    } = useWalletMovementFilters();

    // 3. Busca das movimentações paginadas (hidratado via SSR)
    const {
        data: movementsData,
        typeOptions,
        isLoading: isLoadingMovements,
        error: movementsError,
        reload: reloadMovements,
        paginationContext,
    } = useWalletMovementsPaginated(walletId, filters, initialMovements);

    // 4. Modais secundários por estado (Arquivar / Desarquivar)

    const { context: archiveContext, open: onArchive } = useConfirmAction<WalletSummary>({
        action: (wallet) => archiveWalletAction({ id: wallet.id }),
        messages: ARCHIVE_MESSAGES,
        onSuccess: reloadProfile,
    });
    const { context: restoreContext, open: onRestore } = useConfirmAction<WalletSummary>({
        action: (wallet) => restoreWalletAction({ id: wallet.id }),
        messages: RESTORE_MESSAGES,
        onSuccess: reloadProfile,
    });

    // 5. Contexto de ações da carteira (Rota para Editar + Estado para Arquivar/Desarquivar)
    const walletActionsContext = useMemo<WalletActionContext>(
        () => ({
            onEdit: (w) => router.push(`${walletHref(w.id)}/edit`),
            onArchive,
            onRestore,
        }),
        [router, onArchive, onRestore]
    );

    const movementActionContext = useMemo<StatementItemActionContext>(
        () => ({
            onViewDetails: (item) =>
                console.log("[Ação Visual] Ver detalhes lançamento:", item.id),
        }),
        []
    );

    return {
        profile,
        isLoadingProfile,
        profileError,
        reloadProfile,
        walletActionsContext,
        archiveContext,
        restoreContext,
        movementsData,
        typeOptions,
        isLoadingMovements,
        movementsError,
        reloadMovements,
        movementActionContext,
        filters,
        activeFilterCount,
        applyFilters,
        clearFilters,
        paginationContext,
    };
}