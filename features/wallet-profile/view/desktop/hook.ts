"use client";

import { useWalletProfile } from "@/features/wallet-profile/hooks/use-wallet-profile";
import type { WalletProfileDesktopProps, WalletProfileInput } from "../types";

export function useWalletProfileDesktop({
  profile,
  initialMovements,
}: WalletProfileInput): WalletProfileDesktopProps {
  const { navigation, statement, ...base } = useWalletProfile(profile);

  return {
    ...base,
    statement: {
      ...statement,
      data: initialMovements?.page ?? null,
      typeOptions: initialMovements?.typeOptions ?? [],
      isLoading: navigation.isPending,
      error: initialMovements ? null : "Erro ao carregar movimentações.",
      paginationContext: navigation.paginationContext,
    },
  };
}
