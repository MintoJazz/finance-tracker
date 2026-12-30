import { describe, expect, it } from "vitest";
import { INTENT_RULES } from "../intents";
import { composeDraftSchema } from "../schema";
import { baseOf, findBase, OPERATION_BASES } from "./index";
import type { DraftShape } from "../intents/intent.types";

const validDraft = (): DraftShape => ({
    nature: "PAY",
    base: { accountId: 10, accountKind: "WALLET", amount: 4590, dueDate: "2026-03-05", description: "Padaria" },
    categoryId: 1,
    subcategoryId: 2,
    newCategory: null,
    newSubcategory: null,
    intents: {},
});

const parse = (patch: object) => composeDraftSchema(INTENT_RULES).safeParse({ ...validDraft(), ...patch });
const SLICE = { cycle: { type: "RECURRENCE", id: 40, from: "2026-12-01" }, remaining: 0, total: 1000 };

describe("bases", () => {
    it("sem base, é o lançamento simples; a que não existe não vira outra", () => {
        expect(baseOf({}).key).toBe("SIMPLE");
        expect(findBase("OUTRA")).toBeUndefined();
        expect(new Set(OPERATION_BASES.map(({ key }) => key)).size).toBe(OPERATION_BASES.length);
    });

    it.each<[string, object]>([
        ["base desconhecida", { kind: { key: "OUTRA" } }],
        ["base que não é um objeto", { kind: "PAY_CYCLE" }],
        ["liquidar sem o ciclo", { kind: { key: "PAY_CYCLE" } }],
        ["o ciclo dentro das intenções, como era", { intents: { PAY_CYCLE: SLICE } }],
        ["fatura na base liquidar", { kind: { key: "PAY_CYCLE", slice: SLICE }, intents: { CHOOSE_CARD_INVOICE: { from: "2026-12-01", to: "2026-12-31", dueDate: "2027-01-05", label: "x" } } }],
    ])("recusa %s", (_name, patch) => {
        expect(parse(patch).success).toBe(false);
    });

    it("aceita o simples escrito por extenso", () => {
        expect(parse({ kind: { key: "SIMPLE" } }).success).toBe(true);
    });
});
