import { describe, expect, it } from "vitest";
import { compileOperation, sortNodes } from "./compiler";
import { INTENT_RULES } from "./intents";
import type { DraftShape } from "./intents/intent.types";
import type { PlanNode } from "../models/operation-plan";

const validDraft = (patch: Partial<DraftShape> = {}): DraftShape => ({
    nature: "PAY",
    base: { accountId: 10, accountKind: "WALLET", amount: 4590, dueDate: "2026-03-05", description: "Padaria" },
    categoryId: 1,
    subcategoryId: 2,
    newCategory: null,
    newSubcategory: null,
    intents: {},
    ...patch,
});
const cardDraft = (patch: Partial<DraftShape> = {}): DraftShape =>
    validDraft({ base: { accountId: 20, accountKind: "CREDIT", amount: 4590, dueDate: "2026-03-05", description: "Mercado" }, ...patch });
const INVOICE = { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março 2026" };


describe("compileOperation", () => {
    it("sem intenção ativa: classificação, depois o lançamento (o caso mínimo)", () => {
        const plan = compileOperation(validDraft(), INTENT_RULES);
        expect(plan.nodes.map((n) => [n.id, n.action])).toEqual([
            ["base.classification", "RESOLVE_CLASSIFICATION"],
            ["base.entry", "CREATE_DIRECT_ENTRY"],
        ]);
    });

    it("o lançamento usa a conta existente e a saída da classificação", () => {
        const plan = compileOperation(validDraft(), INTENT_RULES);
        expect(plan.nodes[1].refs).toEqual({
            account: { kind: "existing", id: 10 },
            counterpart: { kind: "node", nodeId: "base.classification" },
        });
        expect(plan.pointers.mainEntry).toEqual({ kind: "node", nodeId: "base.entry" });
    });

    it("leva a classificação nova para o nó, sem criar nada fora dele", () => {
        const plan = compileOperation(
            validDraft({ categoryId: null, subcategoryId: null, newCategory: { name: "Pets", color: "#10B981", icon: "Dog" }, newSubcategory: { name: "Ração", color: "#10B981", icon: "Bone" } }),
            INTENT_RULES,
        );
        expect(plan.nodes).toHaveLength(2);
        expect(plan.nodes[0].input).toMatchObject({ newCategory: { name: "Pets" }, newSubcategory: { name: "Ração" } });
    });

    it("sem a fatura, a competência fica por conta do lançamento (igual ao vencimento)", () => {
        const entry = compileOperation(cardDraft(), INTENT_RULES).nodes[1];
        expect(entry.input).toMatchObject({ competenceDate: null, competenceCycleOfAccount: false });
    });

    it("a fatura muda o lançamento e não cria nó", () => {
        const plan = compileOperation(cardDraft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } }), INTENT_RULES);
        expect(plan.nodes.map((n) => n.id)).toEqual(["base.classification", "base.entry"]);
        expect(plan.nodes[1].input).toMatchObject({ competenceDate: "2026-02-21", competenceCycleOfAccount: true });
    });

    it("uma intenção desligada (null) não entra no plano", () => {
        const plan = compileOperation(cardDraft({ intents: { CHOOSE_CARD_INVOICE: null } }), INTENT_RULES);
        expect(plan.nodes[1].input).toMatchObject({ competenceCycleOfAccount: false });
    });

    it("uma intenção hipotética acrescenta um nó que referencia o lançamento, sem mexer no motor", () => {
        const rule = {
            key: "HYPOTHETICAL",
            slice: INTENT_RULES[0].slice,
            plan: (ctx: import("./intents/intent.types").PlanContext) => {
                ctx.addNode({ id: "x.extra", action: "CREATE_DIRECT_ENTRY", input: {}, refs: { account: ctx.pointers.mainEntry!, counterpart: ctx.pointers.counterpart! }, contextId: 99 });
            },
        };
        const plan = compileOperation(validDraft({ intents: { HYPOTHETICAL: INVOICE } }), [rule]);
        expect(plan.nodes.map((n) => n.id)).toEqual(["base.classification", "base.entry", "x.extra"]);
        expect(plan.nodes[2].contextId).toBe(99);
    });
});

describe("sortNodes", () => {
    const node = (id: string, deps: string[] = []): PlanNode => ({
        id,
        action: "CREATE_DIRECT_ENTRY",
        input: {},
        refs: Object.fromEntries(deps.map((d, i) => [`r${i}`, { kind: "node" as const, nodeId: d }])),
    });

    it("coloca o produtor antes do consumidor", () => {
        expect(sortNodes([node("a", ["b"]), node("b")]).map((n) => n.id)).toEqual(["b", "a"]);
    });

    it("mantém a ordem de criação quando nada depende de nada", () => {
        expect(sortNodes([node("b"), node("a")]).map((n) => n.id)).toEqual(["b", "a"]);
    });

    it("recusa dependência circular", () => {
        expect(() => sortNodes([node("a", ["b"]), node("b", ["a"])])).toThrow("circular");
    });

    it("recusa dependência de nó que não existe", () => {
        expect(() => sortNodes([node("a", ["z"])])).toThrow("inexistente");
    });
});
