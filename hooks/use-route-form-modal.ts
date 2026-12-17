"use client";

import { useCallback } from "react";
import { toast } from "@/components/ui/toast";
import { runWithFeedback, type ResultFeedbackMessages } from "@/lib/result-feedback";
import type { Result } from "@/types/result.types";
import { useRouteModal } from "./use-route-modal";

export interface UseRouteFormModalOptions<TForm> {
  /** Grava o formulário. Falha volta como `Result`, nunca como exceção (`DIR-FE-011`). */
  persist: (data: TForm) => Promise<Result<unknown>>;
  /** Textos do toast; como função, quando citam o que foi gravado. */
  messages: ResultFeedbackMessages | ((data: TForm) => ResultFeedbackMessages);
}

export interface UseRouteFormModalReturn<TForm> {
  isOpen: boolean;
  onSubmit: (data: TForm) => Promise<void>;
  onClose: () => void;
  onOpenChangeComplete: (open: boolean) => void;
}

/**
 * Modal de formulário em rota interceptada: grava, mostra o toast do `Result` e,
 * só em sucesso, fecha pela animação de `useRouteModal` (`DIR-FE-004`).
 */
export function useRouteFormModal<TForm>({
  persist,
  messages,
}: UseRouteFormModalOptions<TForm>): UseRouteFormModalReturn<TForm> {
  const { isOpen, onClose, onOpenChangeComplete } = useRouteModal();

  const onSubmit = useCallback(
    async (data: TForm) => {
      const outcome = await runWithFeedback(
        () => persist(data),
        typeof messages === "function" ? messages(data) : messages,
      );
      toast.add(outcome.feedback);
      if (outcome.ok) onClose();
    },
    [persist, messages, onClose],
  );

  return { isOpen, onSubmit, onClose, onOpenChangeComplete };
}
