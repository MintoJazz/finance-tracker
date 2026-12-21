"use client";

import * as React from "react";
import { Wizard, WizardDrawerLayout } from "@/components/wizard";
import { cn } from "@/lib/utils";
import type { RecurrenceFormValues } from "@/modules/recurrences/models/schemas/recurrence-form.schema";
import { buildRecurrenceEditMobileSteps, buildRecurrenceMobileSteps } from "@/features/create-recurrence/components/steps";
import type { RecurrenceWizardProps } from "@/modules/recurrences/ui/components/recurrence-wizard/types";

/** Wizard mobile (Drawer): um assunto por tela. */
export function RecurrenceWizard({
  options,
  initialData,
  onSubmit,
  onClose,
  submitText,
  variant = "create",
  className,
}: RecurrenceWizardProps) {
  const steps = React.useMemo(() => {
    if (variant === "edit") return buildRecurrenceEditMobileSteps(options, submitText);
    const built = buildRecurrenceMobileSteps(options);
    if (!submitText) return built;
    return built.map((step) =>
      step.id === "review" ? { ...step, submitText } : step
    );
  }, [options, submitText, variant]);

  return (
    <div className={cn("w-full flex flex-col min-h-0 flex-1", className)}>
      <Wizard<RecurrenceFormValues>
        steps={steps}
        initialData={initialData}
        onComplete={onSubmit}
        onClose={onClose}
        pruneInactive={true}
        className="flex flex-col min-h-0 flex-1"
      >
        <WizardDrawerLayout onClose={onClose} />
      </Wizard>
    </div>
  );
}

export { RecurrenceDialogWizard } from "@/domain/recurrences/ui/blocks/recurrence-wizard/dialog";
export * from "@/features/create-recurrence/components/steps";
export * from "@/modules/recurrences/ui/components/recurrence-wizard/types";
