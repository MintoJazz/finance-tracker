"use client";

import { usePathname } from "next/navigation";
import { useContentSegment } from "@/components/side-drawer";
import { useUpdateWalletModal } from "@/features/update-wallet/hooks/use-update-wallet-modal";
import { useModalHref } from "@/hooks/use-modal-href";
import { WALLETS_HREF, walletHref, walletPanelHref } from "@/lib/routes";
import type { UpdateWalletModalInput, UpdateWalletModalProps } from "../types";

/** Aninhada, a edição volta para o painel; sozinha, fecha para a tela de fundo (lista ou página). */
export function useUpdateWalletModalDesktop(input: UpdateWalletModalInput): UpdateWalletModalProps {
  const pathname = usePathname();
  const modalHref = useModalHref();
  const isOverList = useContentSegment() === null;

  const isNested = pathname.startsWith(walletPanelHref(input.id));
  const background = modalHref(isOverList ? WALLETS_HREF : walletHref(input.id));

  return useUpdateWalletModal(input, { closeTo: isNested ? undefined : background });
}
