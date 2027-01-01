"use client";

import { Wizard, WizardDrawerLayout } from "@/components/wizard";
import { cn } from "@/lib/utils";
import type { RecurrenceWizardProps } from "./types";

/** Wizard mobile (Drawer): um assunto por tela. O texto do botão final vem no próprio passo ou em `submitText`. */
export function RecurrenceDrawerWizard<TValues extends object>({
    steps,
    initialData,
    onSubmit,
    onClose,
    footerExtra,
    submitText,
    className,
}: RecurrenceWizardProps<TValues>) {
    return (
        <div className={cn("flex w-full min-h-0 flex-1 flex-col", className)}>
            <Wizard<TValues>
                steps={steps}
                initialData={initialData}
                onComplete={onSubmit}
                onClose={onClose}
                pruneInactive={false}
                className="flex flex-col min-h-0 flex-1"
            >
                <WizardDrawerLayout onClose={onClose} footerExtra={footerExtra} submitText={submitText} />
            </Wizard>
        </div>
    );
}
