"use client";

import { useCallback } from "react";
import { toast } from "@/components/ui/toast";
import { runWithFeedback, type ResultFeedbackMessages } from "@/lib/result-feedback";
import type { Result } from "@/types/result.types";
import { useRouteModal } from "./use-route-modal";

export interface UseRouteFormModalOptions<TForm, TResult = unknown> {
  /** Grava o formulário. Falha volta como `Result`, nunca como exceção (`DIR-FE-011`). */
  persist: (data: TForm) => Promise<Result<TResult>>;
  /** Textos do toast; como função, quando citam o que foi gravado. */
  messages: ResultFeedbackMessages | ((data: TForm) => ResultFeedbackMessages);
  /** Descrição do toast de sucesso quando depende do que a gravação devolveu. */
  describeSuccess?: (data: TForm, result: TResult) => string;
  /** Endereço para onde fechar. Sem ele, volta para a tela anterior do histórico. */
  closeTo?: string;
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
export function useRouteFormModal<TForm, TResult = unknown>({
  persist,
  messages,
  describeSuccess,
  closeTo,
}: UseRouteFormModalOptions<TForm, TResult>): UseRouteFormModalReturn<TForm> {
  const { isOpen, onClose, onOpenChangeComplete } = useRouteModal({ closeTo });

  const onSubmit = useCallback(
    async (data: TForm) => {
      const outcome = await runWithFeedback(
        () => persist(data),
        typeof messages === "function" ? messages(data) : messages,
      );
      toast.add(
        outcome.ok && describeSuccess
          ? { ...outcome.feedback, description: describeSuccess(data, outcome.data as TResult) }
          : outcome.feedback,
      );
      if (outcome.ok) onClose();
    },
    [persist, messages, describeSuccess, onClose],
  );

  return { isOpen, onSubmit, onClose, onOpenChangeComplete };
}
