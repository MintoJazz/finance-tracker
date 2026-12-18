"use client";

import { useStatementInfinite } from "@/features/wallet-profile/hooks/use-statement-infinite";
import { useWalletProfile } from "@/features/wallet-profile/hooks/use-wallet-profile";
import type { WalletProfileInput, WalletProfileMobileProps } from "../types";

export function useWalletProfileMobile({
  profile,
  initialMovements,
}: WalletProfileInput): WalletProfileMobileProps {
  const { navigation, statement, ...base } = useWalletProfile(profile);
  const infinite = useStatementInfinite(profile.id, statement.filters, initialMovements);

  return {
    ...base,
    statement: {
      ...statement,
      ...infinite,
      typeOptions: initialMovements?.typeOptions ?? [],
      isLoading: navigation.isPending,
      error: initialMovements ? null : "Erro ao carregar movimentações.",
    },
  };
}
