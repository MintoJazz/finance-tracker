import type { ComponentType, ReactNode } from "react";
import type { ConfirmDialogContext } from "@/hooks/use-confirm-action";

export interface ConfirmDialogCopy {
  title: string;
  /** Texto antes do nome do item, que o diálogo destaca. */
  descriptionBefore: string;
  /** Texto depois do nome do item. */
  descriptionAfter: ReactNode;
  confirmLabel: string;
  submittingLabel: string;
  icon: ComponentType<{ className?: string }>;
  tone: "default" | "destructive";
}

/** O contexto vem de `useConfirmAction`; os textos, de quem abre o diálogo. */
export interface ConfirmDialogProps extends ConfirmDialogContext {
  copy: ConfirmDialogCopy;
}

export const CONFIRM_MEDIA_TONE_CLASSES: Readonly<Record<ConfirmDialogCopy["tone"], string>> = {
  default: "bg-primary/10 text-primary dark:bg-primary/20",
  destructive: "bg-destructive/10 text-destructive dark:bg-destructive/20",
};
