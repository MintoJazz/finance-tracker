"use client";

import { useMemo } from "react";
import { WizardDrawer } from "@/components/wizard";
import type { CardWizardMobileProps } from "./types";
import { buildCardMobileSteps, cardInitialData } from "./steps";

export function CardWizardMobile({ isOpen, installment, cards, onSubmit, onClose, onOpenChangeComplete }: CardWizardMobileProps) {
    const steps = useMemo(() => buildCardMobileSteps(installment, cards), [installment, cards]);
    const initialData = useMemo(() => cardInitialData(installment, cards), [installment, cards]);

    return (
        <WizardDrawer
            open={isOpen}
            title="Trocar cartão"
            description={`Transfira as parcelas em faturas abertas de "${installment.name}" para outro cartão.`}
            steps={steps}
            initialData={initialData}
            pruneInactive={false}
            onComplete={onSubmit}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        />
    );
}
