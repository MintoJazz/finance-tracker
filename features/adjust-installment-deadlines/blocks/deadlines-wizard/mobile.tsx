"use client";

import type { DeadlinesWizardMobileProps } from "./types";
import { useMemo } from "react";
import { WizardDrawer } from "@/components/wizard";
import {
    buildDeadlinesMobileSteps,
    deadlinesInitialData,
} from "./steps";
import type { AdjustMonthlyDueDayValues } from "@/features/adjust-installment-deadlines/schemas/adjust-installment-deadlines.schema";

export function DeadlinesWizardMobile({
    isOpen,
    installment,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: DeadlinesWizardMobileProps) {
    const steps = useMemo(() => buildDeadlinesMobileSteps(installment), [installment]);
    const initialData = useMemo(() => deadlinesInitialData(installment), [installment]);

    return (
        <WizardDrawer<AdjustMonthlyDueDayValues>
            open={isOpen}
            title="Ajustar dia de vencimento"
            description={`Altere o dia de vencimento das parcelas em aberto de "${installment.name}".`}
            steps={steps}
            initialData={initialData}
            pruneInactive={false}
            onComplete={onSubmit}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        />
    );
}
