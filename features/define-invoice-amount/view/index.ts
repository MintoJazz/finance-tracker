import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useDefineInvoiceAmount } from "../hooks/use-define-invoice-amount";
import InvoiceAmountModalViewDesktop from "./desktop";
import InvoiceAmountModalViewMobile from "./mobile";
import type { InvoiceAmountModalInput, InvoiceAmountModalProps } from "./types";

export const InvoiceAmountModalConfig: AdaptiveConfig<InvoiceAmountModalInput, InvoiceAmountModalProps> = {
    views: {
        mobile: { hook: useDefineInvoiceAmount, View: InvoiceAmountModalViewMobile },
        desktop: { hook: useDefineInvoiceAmount, View: InvoiceAmountModalViewDesktop },
    },
};
