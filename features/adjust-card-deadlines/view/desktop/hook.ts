"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useAdjustCardDeadlinesModal } from "@/features/adjust-card-deadlines/hooks/use-adjust-card-deadlines-modal";
import { CARDS_HREF, cardHref, cardPanelHref } from "@/lib/routes";
import type { AdjustCardDeadlinesModalInput, AdjustCardDeadlinesModalProps } from "../types";

/** Aninhado, o ajuste volta para o painel; sozinho, fecha para a tela de fundo (lista ou página). */
export function useAdjustCardDeadlinesModalDesktop(input: AdjustCardDeadlinesModalInput): AdjustCardDeadlinesModalProps {
  const closeTo = useItemDrawerCloseTo({
    list: CARDS_HREF,
    page: cardHref(input.id),
    panel: cardPanelHref(input.id),
  });

  return useAdjustCardDeadlinesModal(input, { closeTo });
}
