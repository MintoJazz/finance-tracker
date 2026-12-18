"use client";

import { useMemo } from "react";
import { useCardProfile } from "@/features/card-profile/hooks/use-card-profile";
import { useStatementInfinite } from "@/features/card-profile/hooks/use-statement-infinite";
import type { CardProfileInput, CardProfileMobileProps } from "../types";

export function useCardProfileMobile(input: CardProfileInput): CardProfileMobileProps {
  const { navigation, invoice, ...base } = useCardProfile(input);
  const { cardId, range, initialMovements } = input;

  // As páginas seguintes precisam do mesmo ciclo da primeira, que a URL pode não dizer.
  const filter = useMemo(() => ({ ...invoice.filters, ...range }), [invoice.filters, range]);
  const infinite = useStatementInfinite(cardId, filter, initialMovements);

  return {
    ...base,
    invoice: {
      ...invoice,
      ...infinite,
      typeOptions: initialMovements?.typeOptions ?? [],
      isLoading: navigation.isPending,
      error: initialMovements ? null : "Erro ao carregar movimentações.",
    },
  };
}
