"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useAdjustCardLimitModal } from "@/features/adjust-card-limit/hooks/use-adjust-card-limit-modal";
import { CARDS_HREF, cardHref, cardPanelHref } from "@/lib/routes";
import type { AdjustCardLimitModalInput, AdjustCardLimitModalProps } from "../types";

/** Aninhado, o ajuste volta para o painel; sozinho, fecha para a tela de fundo (lista ou página). */
export function useAdjustCardLimitModalDesktop(input: AdjustCardLimitModalInput): AdjustCardLimitModalProps {
  const closeTo = useItemDrawerCloseTo({
    list: CARDS_HREF,
    page: cardHref(input.id),
    panel: cardPanelHref(input.id),
  });

  return useAdjustCardLimitModal(input, { closeTo });
}
