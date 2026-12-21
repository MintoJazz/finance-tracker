"use client";

import type { FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  Wizard,
  WizardDialogLayout,
  WizardNext,
  useWizard,
  type WizardStep,
} from "@/components/wizard";
import { cn } from "@/lib/utils";

export interface InstallmentDialogWizardProps<TValues extends FieldValues> {
  /** Passos montados pelo hook da view. */
  steps: WizardStep<TValues>[];
  initialData?: Partial<TValues>;
  /** Executado ao concluir todas as etapas com dados validados. */
  onSubmit: (data: TValues) => void | Promise<void>;
  onClose?: () => void;
  /** Texto do botão do último passo. */
  submitText: string;
  className?: string;
}

function InstallmentDialogFooter({ onClose, submitText }: { onClose?: () => void; submitText: string }) {
  const { isFirst, isLast, isSubmitting, back } = useWizard();

  return (
    <DialogFooter className="-mx-5 -mb-5 mt-auto flex-row justify-end gap-2 border-t border-border/60 bg-muted/30 px-5 py-3 rounded-b-xl">
      <Button type="button" variant="outline" onClick={isFirst ? onClose : back} disabled={isSubmitting}>
        {isFirst ? "Cancelar" : "Voltar"}
      </Button>
      <WizardNext>{isLast ? submitText : "Continuar"}</WizardNext>
    </DialogFooter>
  );
}

/**
 * Wizard desktop (dentro de um Dialog): começa com um único passo e ganha
 * os passos "Nova categoria"/"Nova subcategoria" quando o usuário escolhe criar.
 */
export function InstallmentDialogWizard<TValues extends FieldValues>({
  steps,
  initialData,
  onSubmit,
  onClose,
  submitText,
  className,
}: InstallmentDialogWizardProps<TValues>) {
  return (
    <Wizard<TValues>
      steps={steps}
      initialData={initialData}
      onComplete={onSubmit}
      onClose={onClose}
      pruneInactive={true}
      className={cn("flex min-h-0 flex-1 flex-col", className)}
    >
      <WizardDialogLayout
        hideProgressWhenSingle
        footer={<InstallmentDialogFooter onClose={onClose} submitText={submitText} />}
      />
    </Wizard>
  );
}
