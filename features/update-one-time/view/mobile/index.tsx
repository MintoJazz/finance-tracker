"use client";

import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { RecurrenceDrawerWizard } from "@/domain/recurrences/ui/blocks/recurrence-wizard/drawer";
import { WizardOptions, type WizardOption } from "@/components/wizard";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { CATEGORY_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { AMOUNT_OPTION } from "@/domain/agreements/ui/components/amount-option";
import { PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
import { SUBMIT_TEXT } from "../../blocks/steps";
import type { EditOneTimeModalProps } from "../types";

const OPTIONS: readonly WizardOption[] = [
    APPEARANCE_OPTION,
    { ...CATEGORY_OPTION, at: ["description", "category"] },
    { ...PAYMENT_METHOD_OPTION, at: ["description", "category", "account"] },
];
const AMOUNT: WizardOption = { ...AMOUNT_OPTION, at: ["description", "category", "account", "amount"], returnTo: "description" };

export default function EditOneTimeModalViewMobile({ isOpen, title, onClose, onOpenChangeComplete, canDropAmount, ...wizard }: EditOneTimeModalProps) {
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
                <DrawerTitle className="sr-only">{title}</DrawerTitle>
                <DrawerDescription className="sr-only">Mude os dados do lançamento marcado.</DrawerDescription>
                <div className="flex flex-col min-h-0 flex-1 px-3.5 pt-1 pb-3">
                    <RecurrenceDrawerWizard {...wizard} onClose={onClose} submitText={SUBMIT_TEXT} footerExtra={<WizardOptions options={canDropAmount ? [...OPTIONS, AMOUNT] : OPTIONS} />} />
                </div>
            </DrawerContent>
        </Drawer>
    );
}
