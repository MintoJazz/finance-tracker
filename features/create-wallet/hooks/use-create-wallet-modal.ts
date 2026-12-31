"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { createWalletAction } from "@/features/create-wallet/actions/create-wallet.action";
import { CreateWalletSchema, type CreateWalletInput } from "@/features/create-wallet/schemas/create-wallet.schema";
import type { CreateWalletModalProps } from "@/features/create-wallet/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = (data: CreateWalletInput) => ({
  successTitle: "Carteira criada",
  successDescription: `A carteira "${data.name}" foi criada com sucesso.`,
  errorTitle: "Erro ao criar carteira",
});

export function useCreateWalletModal({ closeTo }: { closeTo?: string } = {}): CreateWalletModalProps {
  const form = useForm<CreateWalletInput>({
    resolver: zodResolver(CreateWalletSchema),
    defaultValues: { name: "" },
  });

  const modal = useRouteFormModal<CreateWalletInput>({
    persist: createWalletAction,
    messages,
    closeTo,
  });

  return { form, ...modal };
}
