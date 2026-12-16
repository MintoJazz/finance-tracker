"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { updateWalletAction } from "@/features/update-wallet/actions/update-wallet.action";
import {
  UpdateWalletFormSchema,
  type UpdateWalletFormValues,
} from "@/features/update-wallet/schemas/update-wallet.schema";
import type {
  UpdateWalletModalInput,
  UpdateWalletModalProps,
} from "@/features/update-wallet/views/update-wallet-modal/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = (data: UpdateWalletFormValues) => ({
  successTitle: "Carteira atualizada",
  successDescription: `A carteira "${data.name}" foi atualizada com sucesso.`,
  errorTitle: "Erro ao atualizar carteira",
});

/** Desktop e mobile não diferem no estado: os dois usam este hook. */
export function useUpdateWalletModal({ id, name }: UpdateWalletModalInput): UpdateWalletModalProps {
  const form = useForm<UpdateWalletFormValues>({
    resolver: zodResolver(UpdateWalletFormSchema),
    defaultValues: { name },
  });

  const persist = useCallback(
    (data: UpdateWalletFormValues) => updateWalletAction({ id, name: data.name }),
    [id],
  );

  const modal = useRouteFormModal<UpdateWalletFormValues>({ persist, messages });

  return { form, ...modal };
}
