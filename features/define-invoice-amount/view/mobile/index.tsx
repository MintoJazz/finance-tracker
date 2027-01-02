"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Wizard, WizardDrawerLayout } from "@/components/wizard";
import { CLEAR_INVOICE_AMOUNT_DIALOG } from "@/domain/cycles/ui/messages";
import { ClearInvoiceAmountButton } from "../../blocks/clear-button";
import { INVOICE_AMOUNT_TITLE } from "../../blocks/step";
import type { InvoiceAmountFormValues } from "../../schemas/define-invoice-amount.schema";
import type { InvoiceAmountModalProps } from "../types";

export default function InvoiceAmountModalViewMobile({ isOpen, description, steps, initialData, onSubmit, onClose, onOpenChangeComplete, onClear, clearContext }: InvoiceAmountModalProps) {
    return (
        <>
            <Drawer
                open={isOpen}
                onOpenChange={(open) => {
                    if (!open) onClose();
                }}
                onOpenChangeComplete={onOpenChangeComplete}
                showSwipeHandle
            >
                <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-calc(var(--drawer-inset,0px)*2))] max-h-[calc(100dvh-calc(var(--drawer-inset,0px)*2))]">
                    <DrawerTitle className="sr-only">{INVOICE_AMOUNT_TITLE}</DrawerTitle>
                    <DrawerDescription className="sr-only">{description}</DrawerDescription>
                    <div className="flex flex-col min-h-0 flex-1 px-3.5 pt-1 pb-3">
                        <Wizard<InvoiceAmountFormValues> steps={steps} initialData={initialData} onComplete={onSubmit} onClose={onClose} className="flex flex-col min-h-0 flex-1">
                            <WizardDrawerLayout
                                onClose={onClose}
                                hideProgress
                                secondaryAction={onClear && <ClearInvoiceAmountButton label="Remover valor definido" onClick={onClear} className="w-full text-xs" />}
                            />
                        </Wizard>
                    </div>
                </DrawerContent>
            </Drawer>
            <ConfirmDialogMobile copy={CLEAR_INVOICE_AMOUNT_DIALOG} {...clearContext} />
        </>
    );
}
