"use client";

import { useCreateCardModal } from "@/features/create-card/hooks/use-create-card-modal";
import { useModalHref } from "@/hooks/use-modal-href";
import { CARDS_HREF } from "@/lib/routes";
import type { CreateCardModalProps } from "../types";

/** O drawer pode ter tomado o lugar de outro: fecha para a lista, não para ele. */
export function useCreateCardModalDesktop(): CreateCardModalProps {
  const modalHref = useModalHref();
  return useCreateCardModal({ closeTo: modalHref(CARDS_HREF) });
}
