"use client";

import { useState } from "react";
import { useWalletProfile } from "@/features/wallet-profile/hooks/use-wallet-profile";
import { useWalletMovementsInfinite } from "@/modules/movements/ui";
import type { WalletProfileInput, WalletProfileMobileProps } from "../types";

export function useWalletProfileMobile({
  profile,
  initialMovements,
}: WalletProfileInput): WalletProfileMobileProps {
  const base = useWalletProfile(profile);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const { items, typeOptions, total, hasMore, isLoading, isLoadingMore, error, sentinelRef } =
    useWalletMovementsInfinite(profile.id, base.filters, 10, initialMovements);

  return {
    ...base,
    items,
    typeOptions,
    total,
    hasMore,
    isLoadingMovements: isLoading,
    isLoadingMore,
    movementsError: error,
    sentinelRef,
    isFilterDrawerOpen,
    setIsFilterDrawerOpen,
  };
}
