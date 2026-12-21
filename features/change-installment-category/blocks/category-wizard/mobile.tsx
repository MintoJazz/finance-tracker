"use client";

import { useMemo } from "react";
import { WizardDrawer } from "@/components/wizard";
import type { CategoryWizardProps } from "./types";
import { buildCategoryMobileSteps, categoryInitialData } from "./steps";

export function CategoryWizardMobile({ isOpen, installment, options, onSubmit, onClose, onOpenChangeComplete }: CategoryWizardProps) {
    const steps = useMemo(() => buildCategoryMobileSteps(installment, options), [installment, options]);
    const initialData = useMemo(() => categoryInitialData(installment, options), [installment, options]);

    return (
        <WizardDrawer
            open={isOpen}
            title="Trocar categoria"
            description={`Escolha a nova categoria para "${installment.name}".`}
            steps={steps}
            initialData={initialData}
            pruneInactive={true}
            onComplete={onSubmit}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        />
    );
}
