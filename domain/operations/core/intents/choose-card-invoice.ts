import { z } from "zod";
import { PAY_CYCLE_NODE_ID } from "../bases/pay-cycle";
import type { IntentRule } from "./intent.types";

/** A fatura escolhida: o ciclo do cartão (`CycleListItem`: início, fim, vencimento, nome). */
export const ChooseCardInvoiceSliceSchema = z.object({
    from: z.iso.date("Selecione uma fatura válida"),
    to: z.iso.date("Selecione uma fatura válida"),
    dueDate: z.iso.date("Data de vencimento da fatura inválida"),
    label: z.string().min(1, "Selecione uma fatura válida"),
});

export type ChooseCardInvoiceSlice = z.infer<typeof ChooseCardInvoiceSliceSchema>;

/**
 * Escolher a fatura: o lançamento ou o pagamento de um ciclo cai na fatura escolhida, a que contém `from`. Não cria nó. Quem confere o ciclo é o
 * servidor, ao gravar (`cycles`), não o que veio na fatia.
 */
export const chooseCardInvoiceRule: IntentRule<"CHOOSE_CARD_INVOICE", ChooseCardInvoiceSlice> = {
    key: "CHOOSE_CARD_INVOICE",
    slice: ChooseCardInvoiceSliceSchema,
    seed: ChooseCardInvoiceSliceSchema,
    bases: ["SIMPLE", "PAY_CYCLE"],
    changes: ["entry"],
    dependsOn: ["account"],
    initialSlice: () => ({ from: "", to: "", dueDate: "", label: "" }),
    validate: (draft) =>
        draft.base.accountKind === "CREDIT"
            ? []
            : [{ path: ["intents", "CHOOSE_CARD_INVOICE"], message: "A fatura só pode ser escolhida em compras no cartão." }],
    plan: (ctx, slice) => {
        if (ctx.draft.kind?.key === "PAY_CYCLE") return ctx.updateInput(PAY_CYCLE_NODE_ID, { invoiceOn: slice.from });
        ctx.updateInput("base.entry", { competenceDate: slice.from, competenceCycleOfAccount: true });
    },
};
