"use client";

import { DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Wizard,
  WizardDialogLayout,
  WizardNext,
  useWizard,
  type WizardStep,
} from "@/components/wizard";
import type { EditOneTimeFormValues } from "../schemas/update-one-time.schema";
import { SUBMIT_TEXT } from "./steps";

function EditDialogFooter({
  onClose,
  submitText,
}: {
  onClose?: () => void;
  submitText: string;
}) {
  const { isFirst, isLast, isSubmitting, back } = useWizard();

  return (
    <DialogFooter className="-mx-5 -mb-5 mt-auto flex-row justify-end gap-2 border-t border-border/60 bg-muted/30 px-5 py-3 rounded-b-xl">
      <Button
        type="button"
        variant="outline"
        onClick={isFirst ? onClose : back}
        disabled={isSubmitting}
      >
        {isFirst ? "Cancelar" : "Voltar"}
      </Button>
      <WizardNext>{isLast ? submitText : "Continuar"}</WizardNext>
    </DialogFooter>
  );
}

interface Props {
    steps: WizardStep<EditOneTimeFormValues>[];
    initialData: EditOneTimeFormValues;
    onSubmit: (values: EditOneTimeFormValues) => Promise<void>;
    onClose: () => void;
}

/** Wizard desktop (dentro de um Dialog): passos opcionais aparecem conforme o preenchimento. */
export function EditDialogWizard({
    steps,
    initialData,
    onSubmit,
    onClose,
}: Props) {
    return (
        <Wizard
            steps={steps}
            initialData={initialData}
            onComplete={onSubmit}
            onClose={onClose}
            pruneInactive={false}
            className="flex min-h-0 flex-1 flex-col"
        >
            <WizardDialogLayout
                hideProgressWhenSingle
                footer={<EditDialogFooter onClose={onClose} submitText={SUBMIT_TEXT} />}
            />
        </Wizard>
    );
}
