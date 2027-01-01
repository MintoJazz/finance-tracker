"use client";

import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { RecurrenceDrawerWizard } from "@/domain/recurrences/ui/blocks/recurrence-wizard/drawer";
import { WizardOptions, type WizardOption } from "@/components/wizard";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { CATEGORY_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
import { AMOUNT_OPTION } from "@/domain/recurrences/ui/components/recurrence-form/amount-option";
import type { CreateRecurrenceModalProps } from "../types";

const OPTIONS: readonly WizardOption[] = [
    APPEARANCE_OPTION,
    { ...CATEGORY_OPTION, at: ["basics", "category"] },
    { ...PAYMENT_METHOD_OPTION, at: ["basics", "category", "paymentMethod"] },
    { ...AMOUNT_OPTION, at: ["basics", "category", "values"] },
];

export default function CreateRecurrenceModalViewMobile({ isOpen, onClose, onOpenChangeComplete, ...wizard }: CreateRecurrenceModalProps) {
    return (
        <Drawer
            open={isOpen}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            onOpenChangeComplete={onOpenChangeComplete}
            showSwipeHandle
        >
            <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-calc(var(--drawer-inset,0px)*2))] max-h-[calc(100dvh-calc(var(--drawer-inset,0px)*2))]">
                <DrawerTitle className="sr-only">Nova Recorrência</DrawerTitle>
                <DrawerDescription className="sr-only">
                    Cadastre um compromisso financeiro recorrente para acompanhar pagamentos e projeções.
                </DrawerDescription>
                <div className="flex flex-col min-h-0 flex-1 px-3.5 pt-1 pb-3">
                    <RecurrenceDrawerWizard {...wizard} onClose={onClose} footerExtra={<WizardOptions options={OPTIONS} />} />
                </div>
            </DrawerContent>
        </Drawer>
    );
}
