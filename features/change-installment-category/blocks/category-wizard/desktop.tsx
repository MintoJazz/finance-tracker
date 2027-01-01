"use client";

import { useMemo } from "react";
import { WizardSideDrawer } from "@/components/wizard";
import type { CategoryWizardProps } from "./types";
import { categoryTexts, buildCategoryDesktopSteps, categoryInitialData } from "./steps";

export function CategoryWizardDesktop({
    isOpen,
    installment,
    options,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: CategoryWizardProps) {
    const texts = categoryTexts(installment);
    const steps = useMemo(() => buildCategoryDesktopSteps(installment, options), [installment, options]);
    const initialData = useMemo(() => categoryInitialData(installment, options), [installment, options]);

    return (
        <WizardSideDrawer
            isOpen={isOpen}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
            title={texts.title}
            description={texts.description}
            steps={steps}
            initialData={initialData}
            pruneInactive={false}
            submitText="Salvar"
            onSubmit={onSubmit}
        />
    );
}
