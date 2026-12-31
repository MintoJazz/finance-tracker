"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useUpdateCardModal } from "@/features/update-card/hooks/use-update-card-modal";
import { CARDS_HREF, cardHref, cardPanelHref } from "@/lib/routes";
import type { UpdateCardModalInput, UpdateCardModalProps } from "../types";

/** Aninhada, a edição volta para o painel; sozinha, fecha para a tela de fundo (lista ou página). */
export function useUpdateCardModalDesktop(input: UpdateCardModalInput): UpdateCardModalProps {
  const closeTo = useItemDrawerCloseTo({
    list: CARDS_HREF,
    page: cardHref(input.id),
    panel: cardPanelHref(input.id),
  });

  return useUpdateCardModal(input, { closeTo });
}
