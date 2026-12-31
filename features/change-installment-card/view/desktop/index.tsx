"use client";

import { InstallmentActionSideDrawer } from "@/domain/installments/ui/blocks/action-form/side-drawer";
import { InstallmentCardForm } from "@/features/change-installment-card/components/card-form";
import type { ChangeInstallmentCardModalProps } from "@/features/change-installment-card/view/types";

export default function ChangeInstallmentCardModalViewDesktop({
    isOpen,
    installment,
    cards,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: ChangeInstallmentCardModalProps) {
    return (
        <InstallmentActionSideDrawer
            isOpen={isOpen}
            title="Trocar cartão"
            description={`Transfira as parcelas em faturas abertas de "${installment.name}" para outro cartão.`}
            submitText="Trocar cartão"
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            {(form) => (
                <InstallmentCardForm {...form} installment={installment}
                    cards={cards} onSubmit={onSubmit} />
            )}
        </InstallmentActionSideDrawer>
    );
}
