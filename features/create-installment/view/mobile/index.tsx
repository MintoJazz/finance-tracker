"use client";

import { useMemo } from "react";
import { WizardDrawer, WizardOptions, type WizardOption } from "@/components/wizard";
import { APPEARANCE_OPTION, isCreatingCategory } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { CATEGORY_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { ALREADY_IN_TOTAL_OPTION } from "@/domain/cycles/ui/components/already-in-total-option";
import { PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
import { asksCategory } from "@/features/create-installment/blocks/installment-wizard/steps";
import { canBeInInvoiceTotal } from "@/features/create-installment/components/in-invoice-total";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { isCategoryRequired, type InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { CreateInstallmentModalProps } from "@/features/create-installment/view/types";

/** No cartão a categoria é sempre pedida, então a opção dela só existe mês a mês. */
const OPTIONS: readonly WizardOption[] = [
    { ...APPEARANCE_OPTION, when: (data) => isCreatingCategory({ ...data, hasCategory: asksCategory(data) }) },
    { ...PAYMENT_METHOD_OPTION, at: ["basics", "paymentMethod"], description: "Ligue para pôr no cartão ou deixar uma carteira marcada. Sem ele, as parcelas são pagas mês a mês." },
    { ...CATEGORY_OPTION, at: ["basics", "paymentMethod", "category"], when: (data) => !isCategoryRequired(data) },
];

/** Só aparece quando alguma parcela cai numa fatura com valor a detalhar. */
const inInvoiceTotalOption = (options: InstallmentFormOptions): WizardOption => ({
    ...ALREADY_IN_TOTAL_OPTION,
    key: "inInvoiceTotal",
    at: ["paymentMethod", "date", "firstInvoice"],
    when: (data) => canBeInInvoiceTotal(data, options),
});

export default function CreateInstallmentModalViewMobile({
    isOpen,
    options,
    steps,
    initialData,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: CreateInstallmentModalProps) {
    const extras = useMemo(() => [...OPTIONS, inInvoiceTotalOption(options)], [options]);
    return (
        <WizardDrawer<InstallmentFormValues>
            open={isOpen}
            title="Novo Parcelamento"
            description="Cadastre uma compra parcelada para acompanhar as parcelas e o que ainda falta pagar."
            steps={steps}
            initialData={initialData}
            pruneInactive={false}
            footerExtra={<WizardOptions options={extras} />}
            onComplete={onSubmit}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        />
    );
}
