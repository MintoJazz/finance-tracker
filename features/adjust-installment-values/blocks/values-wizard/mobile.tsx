"use client";

import { useMemo, useState } from "react";
import { WizardDrawer, WizardDrawerLayout, WizardStepContent } from "@/components/wizard";
import type { LiveSummaryState } from "@/features/adjust-installment-values/components/live-summary";
import { ValuesSummaryBadge } from "@/features/adjust-installment-values/components/values-summary-badge";
import type { AdjustInstallmentValuesValues } from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";
import type { ValuesWizardMobileProps } from "./types";
import { buildValuesMobileSteps, valuesInitialData, valuesInitialSummary } from "./steps";

export function ValuesWizardMobile({
    isOpen,
    installment,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: ValuesWizardMobileProps) {
    const [summary, setSummary] = useState<LiveSummaryState>(() => valuesInitialSummary(installment));
    const steps = useMemo(() => buildValuesMobileSteps(installment, setSummary), [installment]);
    const initialData = useMemo(() => valuesInitialData(installment), [installment]);

    return (
        <WizardDrawer<AdjustInstallmentValuesValues>
            open={isOpen}
            title="Ajustar valores e parcelas"
            description={`Reestruture a quantidade e o valor das parcelas em aberto de "${installment.name}".`}
            steps={steps}
            initialData={initialData}
            pruneInactive={false}
            onComplete={onSubmit}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            <WizardDrawerLayout onClose={onClose}>
                <div className="flex flex-col gap-2">
                    <ValuesSummaryBadge summary={summary} />
                    <WizardStepContent />
                </div>
            </WizardDrawerLayout>
        </WizardDrawer>
    );
}
