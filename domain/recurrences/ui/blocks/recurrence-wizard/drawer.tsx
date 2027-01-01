"use client";

import { Wizard, WizardDrawerLayout } from "@/components/wizard";
import { cn } from "@/lib/utils";
import type { RecurrenceWizardProps } from "./types";

/** Wizard mobile (Drawer): um assunto por tela. O texto do último passo vem no próprio passo. */
export function RecurrenceDrawerWizard<TValues extends object>({
    steps,
    initialData,
    onSubmit,
    onClose,
    footerExtra,
    className,
}: RecurrenceWizardProps<TValues>) {
    return (
        <div className={cn("flex w-full min-h-0 flex-1 flex-col", className)}>
            <Wizard<TValues>
                steps={steps}
                initialData={initialData}
                onComplete={onSubmit}
                onClose={onClose}
                pruneInactive={true}
                className="flex flex-col min-h-0 flex-1"
            >
                <WizardDrawerLayout onClose={onClose} footerExtra={footerExtra} />
            </Wizard>
        </div>
    );
}
