import { describe, expect, it } from "vitest";
import { compileOperation } from "../compiler";
import { composeDraftSchema } from "../schema";
import { INTENT_RULES } from "./index";

const draft = (accountKind: "WALLET" | "CREDIT", intents: object = { ALREADY_IN_INVOICE_TOTAL: {} }) => ({
    nature: "PAY", categoryId: 1, subcategoryId: 2, newCategory: null, newSubcategory: null, intents,
    base: { accountId: 1, accountKind, amount: 100, dueDate: "2026-03-05", description: "Mercado" },
});
const parse = (input: object) => composeDraftSchema(INTENT_RULES).safeParse(input);
const entryOf = (input: object) => {
    const parsed = parse(input);
    if (!parsed.success) throw parsed.error;
    return compileOperation(parsed.data, INTENT_RULES).nodes.find(({ id }) => id === "base.entry")?.input;
};

describe("alreadyInInvoiceTotalRule", () => {
    it("marca a compra, junto com a fatura escolhida", () => {
        expect(entryOf(draft("CREDIT"))).toMatchObject({ alreadyInInvoiceTotal: true, competenceDate: null });
        const invoice = { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março 2026" };
        expect(entryOf(draft("CREDIT", { ALREADY_IN_INVOICE_TOTAL: {}, CHOOSE_CARD_INVOICE: invoice }))).toMatchObject({ alreadyInInvoiceTotal: true, competenceDate: "2026-02-21" });
    });

    it("sem a opção, a compra não leva a marca", () => {
        expect(entryOf(draft("CREDIT", {}))).not.toHaveProperty("alreadyInInvoiceTotal");
    });

    it("só vale no cartão e não convive com marcar para depois", () => {
        expect(parse(draft("WALLET")).error?.issues[0].message).toMatch(/Só uma compra no cartão/);
        expect(parse(draft("CREDIT", { ALREADY_IN_INVOICE_TOTAL: {}, CREATE_ONE_TIME: {} })).success).toBe(false);
    });
});
