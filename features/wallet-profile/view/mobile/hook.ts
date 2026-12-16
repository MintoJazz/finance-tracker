"use client";

import { useWalletProfile } from "@/features/wallet-profile/hooks/use-wallet-profile";
import { useWalletMovementsInfinite } from "@/modules/movements/ui";
import type { WalletProfileInput, WalletProfileMobileProps } from "../types";

export function useWalletProfileMobile({
  profile,
  initialMovements,
}: WalletProfileInput): WalletProfileMobileProps {
  const base = useWalletProfile(profile);
  const { items, typeOptions, total, hasMore, isLoading, isLoadingMore, error, sentinelRef } =
    useWalletMovementsInfinite(profile.id, base.statement.filters, 10, initialMovements);

  return {
    ...base,
    statement: {
      ...base.statement,
      items,
      typeOptions,
      total,
      hasMore,
      isLoading,
      isLoadingMore,
      error,
      sentinelRef,
    },
  };
}
