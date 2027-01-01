"use client";

import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { RecurrenceDrawerWizard } from "@/domain/recurrences/ui/blocks/recurrence-wizard/drawer";
import { WizardOptions, type WizardOption } from "@/components/wizard";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { CATEGORY_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
import type { EditRecurrenceModalProps } from "../types";

const OPTIONS: readonly WizardOption[] = [
    APPEARANCE_OPTION,
    { ...CATEGORY_OPTION, at: ["basics", "category"] },
    { ...PAYMENT_METHOD_OPTION, at: ["basics", "category", "paymentMethod"] },
];

export default function EditRecurrenceModalViewMobile({ isOpen, onClose, onOpenChangeComplete, ...wizard }: EditRecurrenceModalProps) {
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
                <DrawerTitle className="sr-only">Editar Recorrência</DrawerTitle>
                <DrawerDescription className="sr-only">
                    Mude o nome, a categoria padrão ou o meio de pagamento.
                </DrawerDescription>
                <div className="flex flex-col min-h-0 flex-1 px-3.5 pt-1 pb-3">
                    <RecurrenceDrawerWizard {...wizard} onClose={onClose} submitText="Salvar alterações" footerExtra={<WizardOptions options={OPTIONS} />} />
                </div>
            </DrawerContent>
        </Drawer>
    );
}
