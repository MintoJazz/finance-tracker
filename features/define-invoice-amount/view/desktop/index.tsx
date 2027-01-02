"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { SideDrawerOverlay } from "@/components/side-drawer";
import { WizardSideDrawer } from "@/components/wizard";
import { CLEAR_INVOICE_AMOUNT_DIALOG } from "@/domain/cycles/ui/messages";
import { ClearInvoiceAmountButton } from "../../blocks/clear-button";
import { INVOICE_AMOUNT_TITLE, SUBMIT_TEXT } from "../../blocks/step";
import type { InvoiceAmountModalProps } from "../types";

/** Num drawer por cima da tela aberta, como a operação. */
export default function InvoiceAmountModalViewDesktop({ clearContext, onClear, ...props }: InvoiceAmountModalProps) {
    return (
        <SideDrawerOverlay>
            <WizardSideDrawer {...props} title={INVOICE_AMOUNT_TITLE} submitText={SUBMIT_TEXT} secondaryAction={onClear && <ClearInvoiceAmountButton label="Remover" onClick={onClear} />} />
            <ConfirmDialogDesktop copy={CLEAR_INVOICE_AMOUNT_DIALOG} {...clearContext} />
        </SideDrawerOverlay>
    );
}
