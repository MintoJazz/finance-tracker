"use client";

import { SideDrawerOverlay } from "@/components/side-drawer";
import { WizardSideDrawer } from "@/components/wizard";
import { INVOICE_AMOUNT_TITLE, SUBMIT_TEXT } from "../../blocks/step";
import type { InvoiceAmountModalProps } from "../types";

/** Num drawer por cima da tela aberta, como a operação. */
export default function InvoiceAmountModalViewDesktop(props: InvoiceAmountModalProps) {
    return (
        <SideDrawerOverlay>
            <WizardSideDrawer {...props} title={INVOICE_AMOUNT_TITLE} submitText={SUBMIT_TEXT} />
        </SideDrawerOverlay>
    );
}
