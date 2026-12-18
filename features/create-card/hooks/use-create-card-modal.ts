"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { createCardAction } from "@/features/create-card/actions/create-card.action";
import { CreateCardSchema, type CreateCardInput } from "@/features/create-card/schemas/create-card.schema";
import type { CreateCardModalProps } from "@/features/create-card/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = (data: CreateCardInput) => ({
  successTitle: "Cartão criado",
  successDescription: `O cartão "${data.name}" foi criado com sucesso.`,
  errorTitle: "Erro ao criar cartão",
});

/** Desktop e mobile não diferem no estado: os dois usam este hook. */
export function useCreateCardModal(): CreateCardModalProps {
  const form = useForm<CreateCardInput>({
    resolver: zodResolver(CreateCardSchema),
    defaultValues: { name: "", limit: 0, closingDay: 1, dueDay: 10 },
  });

  const modal = useRouteFormModal<CreateCardInput>({ persist: createCardAction, messages });

  return { form, ...modal };
}
