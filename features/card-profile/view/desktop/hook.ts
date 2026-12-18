"use client";

import { useCardProfile } from "@/features/card-profile/hooks/use-card-profile";
import type { CardProfileDesktopProps, CardProfileInput } from "../types";

export function useCardProfileDesktop(input: CardProfileInput): CardProfileDesktopProps {
  const { navigation, invoice, ...base } = useCardProfile(input);
  const { initialMovements } = input;

  return {
    ...base,
    invoice: {
      ...invoice,
      data: initialMovements?.page ?? null,
      typeOptions: initialMovements?.typeOptions ?? [],
      isLoading: navigation.isPending,
      error: initialMovements ? null : "Erro ao carregar movimentações.",
      paginationContext: navigation.paginationContext,
    },
  };
}
