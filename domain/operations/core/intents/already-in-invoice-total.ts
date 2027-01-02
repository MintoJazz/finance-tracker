import { z } from "zod";
import { ENTRY_NODE_ID } from "../pointers";
import type { IntentRule } from "./intent.types";

const AlreadyInInvoiceTotalSliceSchema = z.object({});

/**
 * A compra já está no total que veio do banco (`DIR-DOM-044`): ela sai do valor não detalhado da fatura em que cai, e o
 * total não muda. Sem a opção, a compra soma. Quem confere se ela cabe é o servidor, ao gravar.
 */
export const alreadyInInvoiceTotalRule: IntentRule<"ALREADY_IN_INVOICE_TOTAL", z.infer<typeof AlreadyInInvoiceTotalSliceSchema>> = {
    key: "ALREADY_IN_INVOICE_TOTAL",
    slice: AlreadyInInvoiceTotalSliceSchema,
    seed: AlreadyInInvoiceTotalSliceSchema,
    initialSlice: () => ({}),
    changes: ["entry"],
    dependsOn: ["account"],
    validate: (draft) =>
        draft.base.accountKind === "CREDIT"
            ? []
            : [{ path: ["intents", "ALREADY_IN_INVOICE_TOTAL"], message: "Só uma compra no cartão pode já estar no total da fatura." }],
    plan: (ctx) => ctx.updateInput(ENTRY_NODE_ID, { alreadyInInvoiceTotal: true }),
};
