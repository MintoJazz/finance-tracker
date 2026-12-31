"use client";

import { useCreateWalletModal } from "@/features/create-wallet/hooks/use-create-wallet-modal";
import { useModalHref } from "@/hooks/use-modal-href";
import { WALLETS_HREF } from "@/lib/routes";
import type { CreateWalletModalProps } from "../types";

/** O drawer pode ter tomado o lugar de outro: fecha para a lista, não para ele. */
export function useCreateWalletModalDesktop(): CreateWalletModalProps {
  const modalHref = useModalHref();
  return useCreateWalletModal({ closeTo: modalHref(WALLETS_HREF) });
}
