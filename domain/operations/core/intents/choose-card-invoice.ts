import { z } from "zod";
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
 * Escolher a fatura: o lançamento do cartão cai no ciclo escolhido. Não cria nó: diz ao lançamento
 * que a competência é o início do ciclo do cartão que contém `from`. Quem confere o ciclo é o
 * servidor, ao gravar (`cycles`), não o que veio na fatia.
 */
export const chooseCardInvoiceRule: IntentRule<"CHOOSE_CARD_INVOICE", ChooseCardInvoiceSlice> = {
    key: "CHOOSE_CARD_INVOICE",
    slice: ChooseCardInvoiceSliceSchema,
    changes: ["entry"],
    dependsOn: ["account"],
    initialSlice: () => ({ from: "", to: "", dueDate: "", label: "" }),
    validate: (draft) =>
        draft.base.accountKind === "CREDIT"
            ? []
            : [{ path: ["intents", "CHOOSE_CARD_INVOICE"], message: "A fatura só pode ser escolhida em compras no cartão." }],
    plan: (ctx, slice) => {
        ctx.updateInput("base.entry", { competenceDate: slice.from, competenceCycleOfAccount: true });
    },
};
