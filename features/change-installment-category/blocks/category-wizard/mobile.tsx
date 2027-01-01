"use client";

import { useMemo } from "react";
import { WizardDrawer, WizardOptions } from "@/components/wizard";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import type { CategoryWizardProps } from "./types";
import { categoryTexts, buildCategoryMobileSteps, categoryInitialData } from "./steps";

export function CategoryWizardMobile({ isOpen, installment, options, onSubmit, onClose, onOpenChangeComplete }: CategoryWizardProps) {
    const texts = categoryTexts(installment);
    const steps = useMemo(() => buildCategoryMobileSteps(installment, options), [installment, options]);
    const initialData = useMemo(() => categoryInitialData(installment, options), [installment, options]);

    return (
        <WizardDrawer
            open={isOpen}
            title={texts.title}
            description={texts.description}
            steps={steps}
            initialData={initialData}
            pruneInactive={false}
            footerExtra={<WizardOptions options={[APPEARANCE_OPTION]} />}
            onComplete={onSubmit}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        />
    );
}
