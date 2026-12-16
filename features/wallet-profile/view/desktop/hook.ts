"use client";

import { useWalletProfile } from "@/features/wallet-profile/hooks/use-wallet-profile";
import { useWalletMovementsPaginated } from "@/modules/movements/ui";
import type { WalletProfileDesktopProps, WalletProfileInput } from "../types";

export function useWalletProfileDesktop({
  profile,
  initialMovements,
}: WalletProfileInput): WalletProfileDesktopProps {
  const base = useWalletProfile(profile);
  const { data, typeOptions, isLoading, error, paginationContext } = useWalletMovementsPaginated(
    profile.id,
    base.filters,
    initialMovements,
  );

  return {
    ...base,
    movementsData: data,
    typeOptions,
    isLoadingMovements: isLoading,
    movementsError: error,
    paginationContext,
  };
}
