"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useUpdateWalletModal } from "@/features/update-wallet/hooks/use-update-wallet-modal";
import { WALLETS_HREF, walletHref, walletPanelHref } from "@/lib/routes";
import type { UpdateWalletModalInput, UpdateWalletModalProps } from "../types";

/** Aninhada, a edição volta para o painel; sozinha, fecha para a tela de fundo (lista ou página). */
export function useUpdateWalletModalDesktop(input: UpdateWalletModalInput): UpdateWalletModalProps {
  const closeTo = useItemDrawerCloseTo({
    list: WALLETS_HREF,
    page: walletHref(input.id),
    panel: walletPanelHref(input.id),
  });

  return useUpdateWalletModal(input, { closeTo });
}
