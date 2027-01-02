"use client";

import { useCallback, useState } from "react";
import { toast } from "@/components/ui/toast";
import { useConfirmAction, type ConfirmDialogContext, type UseConfirmActionOptions } from "@/hooks/use-confirm-action";
import { runWithFeedback } from "@/lib/result-feedback";
import type { Result } from "@/types/result.types";

export interface UseConfirmPreviewedActionOptions<T, TPreview> extends UseConfirmActionOptions<T> {
  /** Busca no servidor o que a ação vai fazer, antes de abrir o diálogo. */
  loadPreview: (item: T) => Promise<Result<TPreview>>;
}

export interface UseConfirmPreviewedActionReturn<T, TPreview> {
  /** Busca a prévia e abre o diálogo; se ela falhar, só avisa. */
  open: (item: T) => Promise<void>;
  context: ConfirmDialogContext;
  preview: TPreview | null;
}

/** `useConfirmAction` com um resumo do servidor no texto do diálogo. */
export function useConfirmPreviewedAction<T extends { name?: string }, TPreview>({
  loadPreview,
  ...options
}: UseConfirmPreviewedActionOptions<T, TPreview>): UseConfirmPreviewedActionReturn<T, TPreview> {
  const [preview, setPreview] = useState<TPreview | null>(null);
  const { open: confirm, context } = useConfirmAction<T>(options);
  const { successTitle, errorTitle } = options.messages;

  const open = useCallback(
    async (item: T) => {
      const outcome = await runWithFeedback(() => loadPreview(item), { successTitle, errorTitle });
      if (!outcome.ok || outcome.data === undefined) {
        toast.add(outcome.feedback);
        return;
      }
      setPreview(outcome.data);
      confirm(item);
    },
    [loadPreview, confirm, successTitle, errorTitle],
  );

  return { open, context, preview };
}
