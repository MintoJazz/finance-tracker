import { Calendar } from "lucide-react";
import { z } from "zod";
import { ChooseCardInvoiceSliceSchema } from "@/domain/operations/core/intents/choose-card-invoice";
import type { OperationExtension, StepScreen } from "@/domain/operations/ui/extension.types";
import { InvoiceRow } from "./blocks/invoice-row";
import { InvoiceStepMobile } from "./blocks/steps/invoice/invoice-step";

const STEP_ID = "invoice";

const schema = z.object({
    intents: z.object({ CHOOSE_CARD_INVOICE: ChooseCardInvoiceSliceSchema }, { error: "Selecione uma fatura do cartão para continuar." }),
});

const screen: StepScreen = {
    id: STEP_ID,
    title: "Fatura do Cartão",
    description: "Escolha a fatura do cartão na qual esta compra será lançada.",
    field: "intents.CHOOSE_CARD_INVOICE",
    schema,
    Component: InvoiceStepMobile,
};

/** A extensão da fatura: fluxo, oferta, passo e cartão da revisão. A regra é `core/intents/choose-card-invoice`. */
export const chooseCardInvoiceExtension: OperationExtension<"CHOOSE_CARD_INVOICE"> = {
    key: "CHOOSE_CARD_INVOICE",
    flow: {
        addSteps: [{ id: STEP_ID, order: 5100 }],
        offerAt: ["account", "date", STEP_ID],
        offerWhen: (_draft, pointers) => pointers.accountKind === "CREDIT",
    },
    offer: { label: "Escolher fatura", icon: Calendar, description: "Permite escolher manualmente a fatura do cartão para este lançamento.", isMobileOnly: true },
    optionRow: InvoiceRow,
    steps: { [STEP_ID]: { mobile: [screen] } },
    summary: (draft, options) => {
        const slice = draft.intents?.CHOOSE_CARD_INVOICE;
        if (!slice) return null;
        const card = options.accounts.find((account) => account.id === draft.base?.accountId);
        return {
            id: "summary.choose-card-invoice",
            order: 3100,
            title: "Fatura do Cartão",
            icon: "Calendar",
            badge: { label: "Manual", tone: "neutral" },
            rows: [
                { id: "invoice", label: "Fatura Selecionada", value: { kind: "text", text: slice.label?.trim() || "Não selecionada" }, stepId: STEP_ID },
                ...(slice.dueDate ? [{ id: "dueDate", label: "Vencimento da Fatura", value: { kind: "date" as const, iso: slice.dueDate }, stepId: STEP_ID }] : []),
                { id: "card", label: "Cartão", value: { kind: "text", text: card?.name ?? "Não selecionado" }, stepId: "account" },
            ],
        };
    },
};
