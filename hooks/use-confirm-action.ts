"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "@/components/ui/toast";
import { runWithFeedback } from "@/lib/result-feedback";
import type { Result } from "@/types/result.types";

export interface ConfirmActionMessages<T> {
  successTitle: string;
  successDescription?: (item: T) => string;
  /** Sucesso que não grava nada (ex.: simulação) usa o toast informativo. */
  successType?: "info";
  /** Título do toast quando a ação falha; a descrição é a mensagem do `Result`. */
  errorTitle: string;
}

export interface UseConfirmActionOptions<T> {
  /** Ação confirmada. Falha volta como `Result`, nunca como exceção (`DIR-FE-011`). */
  action: (item: T) => Promise<Result<unknown>>;
  messages: ConfirmActionMessages<T>;
  /** Nome exibido no diálogo. Padrão: `item.name`. */
  getName?: (item: T) => string;
  /** Roda depois do sucesso, antes de fechar (ex.: recarregar dados do cliente). */
  onSuccess?: (item: T) => void | Promise<void>;
}

/** Props que o diálogo de confirmação recebe por spread. */
export interface ConfirmDialogContext {
  isOpen: boolean;
  /** Nome do item alvo, exibido no texto do diálogo. */
  entityName: string;
  isSubmitting: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  onOpenChangeComplete: (open: boolean) => void;
}

export interface UseConfirmActionReturn<T> {
  /** Abre o diálogo para o item. */
  open: (item: T) => void;
  context: ConfirmDialogContext;
}

/**
 * Diálogo de confirmação aberto por estado local, sem query param (`DIR-FE-015`).
 * A UI se atualiza pelo `revalidatePath` da action, sem refresh manual do roteador.
 */
export function useConfirmAction<T extends { name?: string }>({
  action,
  messages,
  getName,
  onSuccess,
}: UseConfirmActionOptions<T>): UseConfirmActionReturn<T> {
  const [target, setTarget] = useState<T | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const open = useCallback((item: T) => {
    setTarget(item);
    setIsOpen(true);
  }, []);

  const onClose = useCallback(() => setIsOpen(false), []);

  // Mantém o alvo durante a animação de saída para o texto não sumir; limpa no fim.
  const onOpenChangeComplete = useCallback((nextOpen: boolean) => {
    if (!nextOpen) setTarget(null);
  }, []);

  const onConfirm = useCallback(async () => {
    if (!target || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const outcome = await runWithFeedback(() => action(target), {
        successTitle: messages.successTitle,
        successDescription: messages.successDescription?.(target),
        errorTitle: messages.errorTitle,
      });
      if (outcome.ok) {
        try {
          await onSuccess?.(target);
        } catch (error) {
          // A ação já foi gravada; falha só no pós-processamento local.
          console.error("[useConfirmAction] Erro após confirmar:", error);
        }
        setIsOpen(false);
      }
      toast.add(outcome.ok && messages.successType ? { ...outcome.feedback, type: messages.successType } : outcome.feedback);
    } finally {
      setIsSubmitting(false);
    }
  }, [target, isSubmitting, action, messages, onSuccess]);

  const context = useMemo<ConfirmDialogContext>(
    () => ({
      isOpen,
      entityName: target ? (getName?.(target) ?? target.name ?? "") : "",
      isSubmitting,
      onConfirm,
      onClose,
      onOpenChangeComplete,
    }),
    [isOpen, target, getName, isSubmitting, onConfirm, onClose, onOpenChangeComplete],
  );

  return { open, context };
}
