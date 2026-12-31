"use client";

import { useMemo } from "react";
import { useBreadcrumbLabel } from "@/components/header";
import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import { ARCHIVE_WALLET_MESSAGES, RESTORE_WALLET_MESSAGES } from "@/domain/wallets/ui/messages";
import { archiveWalletAction } from "@/features/archive-wallet/actions/archive-wallet.action";
import { restoreWalletAction } from "@/features/restore-wallet/actions/restore-wallet.action";
import type { StatementBaseSlice } from "@/features/wallet-profile/blocks/statement/types";
import type {
  StatementItemActionContext,
  WalletProfileCommandContext,
} from "@/features/wallet-profile/commands/types";
import { useStatementFilters } from "@/features/wallet-profile/hooks/use-statement-filters";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { walletHref } from "@/lib/routes";

const archive = (wallet: WalletDetails) => archiveWalletAction({ id: wallet.id });
const restore = (wallet: WalletDetails) => restoreWalletAction({ id: wallet.id });

const MOVEMENT_ACTION_CONTEXT: StatementItemActionContext = {
  onViewDetails: (item) => console.log("[Ação Visual] Ver detalhes lançamento:", item.id),
};

/**
 * O que desktop e mobile têm em comum. O perfil vem da Server Page: depois de uma
 * escrita, o `revalidatePath` da action entrega o perfil novo por props.
 */
export function useWalletProfile(profile: WalletDetails) {
  const modalHref = useModalHref();
  const basePath = walletHref(profile.id);
  useBreadcrumbLabel("walletProfile", profile.name);

  const { filters, activeFilterCount, applyFilters, clearFilters, paginationContext, isPending } =
    useStatementFilters({ basePath });

  const { context: archiveContext, open: onArchive } = useConfirmAction<WalletDetails>({
    action: archive,
    messages: ARCHIVE_WALLET_MESSAGES,
  });
  const { context: restoreContext, open: onRestore } = useConfirmAction<WalletDetails>({
    action: restore,
    messages: RESTORE_WALLET_MESSAGES,
  });

  const commandContext = useMemo<WalletProfileCommandContext>(
    () => ({
      item: profile,
      editHref: (wallet) => modalHref(`${walletHref(wallet.id)}/edit`),
      onArchive,
      onRestore,
    }),
    [profile, modalHref, onArchive, onRestore],
  );

  const statement: StatementBaseSlice = {
    filters,
    activeFilterCount,
    applyFilters,
    clearFilters,
    basePath,
    actionContext: MOVEMENT_ACTION_CONTEXT,
  };

  return {
    profile,
    statement,
    navigation: { paginationContext, isPending },
    commandContext,
    archiveContext,
    restoreContext,
  };
}

export type WalletProfileBase = ReturnType<typeof useWalletProfile>;
