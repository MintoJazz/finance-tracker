"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { updateCardAction } from "@/features/update-card/actions/update-card.action";
import {
  UpdateCardFormSchema,
  type UpdateCardFormValues,
} from "@/features/update-card/schemas/update-card.schema";
import type { UpdateCardModalInput, UpdateCardModalProps } from "@/features/update-card/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = (data: UpdateCardFormValues) => ({
  successTitle: "Cartão atualizado",
  successDescription: `O cartão "${data.name}" foi atualizado com sucesso.`,
  errorTitle: "Erro ao atualizar cartão",
});

/** Desktop e mobile não diferem no estado: os dois usam este hook. */
export function useUpdateCardModal({ id, name, limit, closingDay, dueDay }: UpdateCardModalInput): UpdateCardModalProps {
  const form = useForm<UpdateCardFormValues>({
    resolver: zodResolver(UpdateCardFormSchema),
    defaultValues: { name, limit, closingDay, dueDay },
  });

  const persist = useCallback((data: UpdateCardFormValues) => updateCardAction({ id, ...data }), [id]);

  const modal = useRouteFormModal<UpdateCardFormValues>({ persist, messages });

  return { form, ...modal };
}
