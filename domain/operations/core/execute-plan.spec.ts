import { describe, expect, it, vi } from "vitest";
import { compileOperation } from "./compiler";
import { contextsOf, executePlan, resolveRef, type NodeHandlers } from "./execute-plan";
import { INTENT_RULES } from "./intents";
import type { DraftShape } from "./intents/intent.types";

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


function handlers(overrides: Partial<NodeHandlers> = {}): NodeHandlers {
    return {
        RESOLVE_CLASSIFICATION: vi.fn(async () => ({ id: 77 })),
        CREATE_DIRECT_ENTRY: vi.fn(async ({ ref }) => ({ id: ref("account") * 1000 + ref("counterpart") })),
        PAY_CYCLE: vi.fn(async () => ({ id: 900 })),
        CREATE_ONE_TIME_AGREEMENT: vi.fn(async () => ({ id: 900 })),
        ...overrides,
    };
}

describe("executePlan", () => {
    it("chama o handler de cada nó na ordem, passando a saída de um como referência do outro", async () => {
        const result = await executePlan(compileOperation(validDraft(), INTENT_RULES), handlers(), 5);
        expect(result.nodes["base.classification"]).toEqual({ id: 77 });
        expect(result.mainEntryId).toBe(10 * 1000 + 77);
        expect(result.counterpartId).toBe(77);
    });

    it("o handler recebe o espaço da operação, ou o do próprio nó", async () => {
        const spy = vi.fn(async () => ({ id: 1 }));
        const plan = compileOperation(validDraft(), INTENT_RULES);
        plan.nodes[0] = { ...plan.nodes[0], contextId: 9 };
        await executePlan(plan, handlers({ RESOLVE_CLASSIFICATION: spy, CREATE_DIRECT_ENTRY: async () => ({ id: 2 }) }), 5);
        expect(spy).toHaveBeenCalledWith(expect.objectContaining({ contextId: 9 }));
        expect(contextsOf(plan, 5)).toEqual([9, 5]);
    });

    it("um erro de handler interrompe o plano e chega a quem chamou (a transação desfaz)", async () => {
        const entry = vi.fn();
        await expect(
            executePlan(compileOperation(validDraft(), INTENT_RULES), handlers({ RESOLVE_CLASSIFICATION: async () => { throw new Error("falhou"); }, CREATE_DIRECT_ENTRY: entry }), 5),
        ).rejects.toThrow("falhou");
        expect(entry).not.toHaveBeenCalled();
    });
});

describe("resolveRef", () => {
    it("existente, nó e porta", () => {
        const done = { a: { id: 1, ports: { receivable: 60 } } };
        expect(resolveRef({ kind: "existing", id: 3 }, done)).toBe(3);
        expect(resolveRef({ kind: "node", nodeId: "a" }, done)).toBe(1);
        expect(resolveRef({ kind: "node", nodeId: "a", port: "receivable" }, done)).toBe(60);
        expect(resolveRef(null, done)).toBeNull();
    });

    it("recusa nó não executado e porta inexistente", () => {
        expect(() => resolveRef({ kind: "node", nodeId: "x" }, {})).toThrow("ainda não");
        expect(() => resolveRef({ kind: "node", nodeId: "a", port: "p" }, { a: { id: 1 } })).toThrow("saída");
    });
});
