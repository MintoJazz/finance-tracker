"use client";

import { WizardDrawer, WizardOptions } from "@/components/wizard";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { CreateInstallmentModalProps } from "@/features/create-installment/view/types";

export default function CreateInstallmentModalViewMobile({
    isOpen,
    steps,
    initialData,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: CreateInstallmentModalProps) {
    return (
        <WizardDrawer<InstallmentFormValues>
            open={isOpen}
            title="Novo Parcelamento"
            description="Cadastre uma compra parcelada para acompanhar as parcelas e o que ainda falta pagar."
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
