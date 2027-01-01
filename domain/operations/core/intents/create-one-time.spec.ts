import { describe, expect, it } from "vitest";
import { compileOperation } from "../compiler";
import { composeDraftSchema } from "../schema";
import { INTENT_RULES } from ".";
import type { DraftShape } from "./intent.types";

const base = { amount: 85000, dueDate: "2027-01-15", description: "Conserto do carro", accountId: 10, accountKind: "WALLET" };
const draft = (patch: object = {}) => ({ nature: "PAY", base, categoryId: 1, subcategoryId: 77, newCategory: null, newSubcategory: null, intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {}, SET_ONE_TIME_AMOUNT: {} }, ...patch });
const schema = composeDraftSchema(INTENT_RULES);
const errorsOf = (input: unknown) => schema.safeParse(input).error?.issues.map(({ message }) => message) ?? [];
const planOf = (input: unknown) => compileOperation(schema.parse(input) as DraftShape, INTENT_RULES);

describe("createOneTimeRule", () => {
    it("o plano classifica e cria o acordo, sem lançamento comum", () => {
        const { nodes, pointers } = planOf(draft());
        expect(nodes.map(({ action }) => action)).toEqual(["RESOLVE_CLASSIFICATION", "CREATE_ONE_TIME_AGREEMENT"]);
        expect(nodes[1]).toMatchObject({ input: { nature: "PAY", name: "Conserto do carro", amount: 85000, dueDate: "2027-01-15", accountKind: "WALLET" }, refs: { category: { kind: "node", nodeId: nodes[0].id } } });
        expect(nodes[1].refs.account).toEqual({ kind: "existing", id: 10 });
        expect(pointers.mainEntry).toEqual({ kind: "node", nodeId: nodes[1].id });
    });

    it("sem escolher a categoria nem o meio de pagamento, cria só o acordo, e o que tiver ficado no rascunho não vale", () => {
        const { nodes } = planOf(draft({ intents: { CREATE_ONE_TIME: {} } }));
        expect(nodes.map(({ action }) => action)).toEqual(["CREATE_ONE_TIME_AGREEMENT"]);
        expect(nodes[0]).toMatchObject({ refs: {}, input: { accountKind: null } });
        expect(errorsOf(draft({ subcategoryId: null, intents: { CREATE_ONE_TIME: {} } }))).toEqual([]);
        // Desligou a categoria antes de dar nome à subcategoria nova.
        expect(errorsOf(draft({ categoryId: null, subcategoryId: null, newCategory: { name: "Carro", color: null, icon: null }, newSubcategory: { name: "", color: null, icon: null }, intents: { CREATE_ONE_TIME: {} } }))).toEqual([]);
    });

    it("o cartão também serve de sugestão", () => {
        const [, node] = planOf(draft({ base: { ...base, accountId: 20, accountKind: "CREDIT" } })).nodes;
        expect(node).toMatchObject({ input: { accountKind: "CREDIT" }, refs: { account: { kind: "existing", id: 20 } } });
    });

    it("aceita data passada; a descrição continua exigida, e o valor e a categoria, com a opção ligada", () => {
        expect(errorsOf(draft({ base: { ...base, dueDate: "2020-01-01" } }))).toEqual([]);
        expect(errorsOf(draft({ base: { ...base, description: " " } }))).toEqual(["Informe uma descrição para a operação"]);
        expect(errorsOf(draft({ base: { ...base, amount: 0 } }))).toEqual(["O valor deve ser maior que zero"]);
        expect(errorsOf(draft({ subcategoryId: null }))).toEqual(["Selecione ou crie uma subcategoria"]);
    });

    it("não convive com a fatura nem com liquidar um ciclo", () => {
        const CHOOSE_CARD_INVOICE = { from: "2027-01-01", to: "2027-01-31", dueDate: "2027-02-05", label: "Janeiro" };
        expect(errorsOf(draft({ base: { ...base, accountId: 20, accountKind: "CREDIT" }, intents: { CREATE_ONE_TIME: {}, CHOOSE_CARD_INVOICE } }))).toContainEqual(expect.stringContaining("junto"));
        const slice = { cycle: { type: "RECURRENCE", id: 40, from: "2026-12-01" }, remaining: 0, total: 1000 };
        expect(errorsOf(draft({ kind: { key: "PAY_CYCLE", slice } }))).toContain("Essa opção da operação não existe.");
    });
});
