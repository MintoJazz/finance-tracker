import { describe, expect, it, vi } from "vitest";
import type { NodeHandlers } from "@/domain/operations/core/execute-plan";
import type { DraftShape } from "@/domain/operations/core/intents/intent.types";
import { makeExecuteOperation } from "./execute-operation.use-case";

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


const session = { partyId: 1, contextId: 5 };

function setup(access: { canManageBalances: boolean } | null = { canManageBalances: true }, handlers?: Partial<NodeHandlers>) {
    const all: NodeHandlers = {
        RESOLVE_CLASSIFICATION: vi.fn(async () => ({ id: 77 })),
        CREATE_DIRECT_ENTRY: vi.fn(async () => ({ id: 500 })),
        PAY_CYCLE: vi.fn(async () => ({ id: 900 })),
        CREATE_ONE_TIME_AGREEMENT: vi.fn(async () => ({ id: 900 })),
        ...handlers,
    };
    const findSpaceAccess = vi.fn(async () => access);
    const runInTransaction = vi.fn(async (work: (h: NodeHandlers) => Promise<unknown>) => work(all)) as never;
    return { execute: makeExecuteOperation({ findSpaceAccess, runInTransaction }), findSpaceAccess, all, runInTransaction };
}

describe("executeOperation", () => {
    it("grava o caso mínimo: classificação e lançamento", async () => {
        const { execute, all } = setup();
        const result = await execute(session, validDraft());
        expect(result).toMatchObject({ success: true, data: { mainEntryId: 500, counterpartId: 77 } });
        expect(all.RESOLVE_CLASSIFICATION).toHaveBeenCalledTimes(1);
        expect(all.CREATE_DIRECT_ENTRY).toHaveBeenCalledTimes(1);
    });

    it("sem vínculo ou sem permissão, não abre transação", async () => {
        for (const access of [null, { canManageBalances: false }]) {
            const { execute, runInTransaction } = setup(access);
            expect(await execute(session, validDraft())).toEqual({ success: false, error: "Sem permissão para registrar operações neste contexto!" });
            expect(runInTransaction).not.toHaveBeenCalled();
        }
    });

    // DEC-032 (4): mensagens em português para o usuário.
    it("rascunho inválido volta com a mensagem do schema, sem chave técnica, e não abre transação", async () => {
        const { execute, runInTransaction } = setup();
        const result = await execute(session, validDraft({ intents: { CHOOSE_CARD_INVOICE: INVOICE } }));
        expect(result).toEqual({ success: false, error: "A fatura só pode ser escolhida em compras no cartão." });
        expect(runInTransaction).not.toHaveBeenCalled();
    });

    it("recebimento em cartão e subcategoria ausente são recusados em português", async () => {
        const { execute } = setup();
        expect(await execute(session, cardDraft({ nature: "RECEIVE" }))).toEqual({ success: false, error: "Cartão de crédito não é permitido em operações de recebimento." });
        expect(await execute(session, validDraft({ subcategoryId: null }))).toEqual({ success: false, error: "Selecione ou crie uma subcategoria" });
    });

    it("erro de regra dos donos chega ao usuário; erro inesperado vira mensagem genérica (sem err.message)", async () => {
        const { DomainError } = await import("@/lib/domain-error");
        const known = setup(undefined, { CREATE_DIRECT_ENTRY: async () => { throw new DomainError("A carteira selecionada está arquivada."); } });
        expect(await known.execute(session, validDraft())).toEqual({ success: false, error: "A carteira selecionada está arquivada." });

        vi.spyOn(console, "error").mockImplementation(() => {});
        const unknown = setup(undefined, { CREATE_DIRECT_ENTRY: async () => { throw new Error("prisma: connection refused at 10.0.0.5"); } });
        const result = await unknown.execute(session, validDraft());
        expect(result.success).toBe(false);
        expect(result.error).not.toMatch(/prisma|10\.0\.0\.5/);
    });

    it("um plano com nó em outro espaço confere o acesso a esse espaço também (propriedade 7)", async () => {
        const { INTENT_RULES } = await import("@/domain/operations/core/intents");
        const rule = { key: "OUTRO", slice: INTENT_RULES[0].slice, plan: (ctx: import("@/domain/operations/core/intents/intent.types").PlanContext) => { ctx.addNode({ id: "x", action: "CREATE_DIRECT_ENTRY", contextId: 99, input: {}, refs: { account: ctx.pointers.account!, counterpart: ctx.pointers.counterpart! } }); } };
        const findSpaceAccess = vi.fn(async (contextId: number) => (contextId === 99 ? { canManageBalances: false } : { canManageBalances: true }));
        const execute = makeExecuteOperation({ findSpaceAccess, runInTransaction: vi.fn() as never, rules: [rule] });
        expect(await execute(session, { ...validDraft(), intents: { OUTRO: INVOICE } })).toEqual({ success: false, error: "Sem permissão para registrar operações em um dos espaços desta operação!" });
        expect(findSpaceAccess).toHaveBeenCalledWith(99, 1);
    });
});
