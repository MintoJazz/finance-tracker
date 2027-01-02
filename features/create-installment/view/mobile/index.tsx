"use client";

import { WizardDrawer, WizardOptions, type WizardOption } from "@/components/wizard";
import { APPEARANCE_OPTION, isCreatingCategory } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { CATEGORY_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
import { asksCategory } from "@/features/create-installment/blocks/installment-wizard/steps";
import { isCategoryRequired, type InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { CreateInstallmentModalProps } from "@/features/create-installment/view/types";

/** No cartão a categoria é sempre pedida, então a opção dela só existe mês a mês. */
const OPTIONS: readonly WizardOption[] = [
    { ...APPEARANCE_OPTION, when: (data) => isCreatingCategory({ ...data, hasCategory: asksCategory(data) }) },
    { ...PAYMENT_METHOD_OPTION, at: ["basics", "paymentMethod"], description: "Ligue para pôr no cartão ou deixar uma carteira marcada. Sem ele, as parcelas são pagas mês a mês." },
    { ...CATEGORY_OPTION, at: ["basics", "paymentMethod", "category"], when: (data) => !isCategoryRequired(data) },
];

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
            footerExtra={<WizardOptions options={OPTIONS} />}
            onComplete={onSubmit}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        />
    );
}
