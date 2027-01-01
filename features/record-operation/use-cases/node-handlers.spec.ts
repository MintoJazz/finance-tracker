import { describe, expect, it, vi } from "vitest";
import { CardDomainError } from "@/domain/cards/core/card-entry-rule";
import { WalletDomainError } from "@/domain/wallets/core/wallet-entry-rule";
import type { PlanNode } from "@/domain/operations/models/operation-plan";
import { makeNodeHandlers, type NodePorts } from "./node-handlers";

const wallet = { id: 10, name: "Carteira", contextId: 1, isArchived: false };
const card = { id: 20, name: "Cartão", contextId: 1, isArchived: false };

function ports(overrides: Partial<NodePorts> = {}): NodePorts {
    return {
        findWallet: vi.fn(async () => wallet),
        findCard: vi.fn(async () => card),
        resolveSubcategoryId: vi.fn(async () => 77),
        createEntry: vi.fn(async () => ({ id: 500 })),
        findCyclePeriod: vi.fn(async () => ({ from: "2026-02-21", to: "2026-03-20" })),
        settleCycle: vi.fn(async () => ({ id: 900 })),
        createAgreementAccount: vi.fn(async () => ({ id: 60 })),
        saveSettlementRule: vi.fn(async () => undefined),
        ...overrides,
    };
}

const entryNode = (input: Record<string, unknown> = {}): PlanNode => ({
    id: "base.entry",
    action: "CREATE_DIRECT_ENTRY",
    input: { nature: "PAY", accountKind: "WALLET", amount: 4590, description: "Padaria", dueDate: "2026-03-05", competenceDate: null, competenceCycleOfAccount: false, ...input },
    refs: {},
});

const run = (p: NodePorts, node: PlanNode) =>
    makeNodeHandlers(p).CREATE_DIRECT_ENTRY({ node, contextId: 1, ref: (name) => (name === "account" ? (node.input.accountKind === "CREDIT" ? 20 : 10) : 77) });

describe("RESOLVE_CLASSIFICATION", () => {
    it("entrega a classificação ao dono (categories) e devolve a subcategoria", async () => {
        const p = ports();
        const node: PlanNode = { id: "c", action: "RESOLVE_CLASSIFICATION", input: { categoryId: 1, subcategoryId: 2 }, refs: {} };
        expect(await makeNodeHandlers(p).RESOLVE_CLASSIFICATION({ node, contextId: 1, ref: () => 0 })).toEqual({ id: 77 });
        expect(p.resolveSubcategoryId).toHaveBeenCalledWith(1, { categoryId: 1, subcategoryId: 2 });
    });
});

describe("CREATE_DIRECT_ENTRY", () => {
    it("grava pela porta de movements, com conta e contrapartida", async () => {
        const p = ports();
        expect(await run(p, entryNode())).toEqual({ id: 500 });
        expect(p.createEntry).toHaveBeenCalledWith(1, expect.objectContaining({ type: "DIRECT", dueDate: "2026-03-05", competenceDate: "2026-03-05" }));
    });

    // DEC-032 (1): o servidor confere a conta pelo dono; não confia no tipo declarado.
    it("carteira inexistente ou de outro espaço não grava", async () => {
        const p = ports({ findWallet: vi.fn(async () => null) });
        await expect(run(p, entryNode())).rejects.toBeInstanceOf(WalletDomainError);
        expect(p.createEntry).not.toHaveBeenCalled();
    });

    it("carteira arquivada não grava", async () => {
        const p = ports({ findWallet: vi.fn(async () => ({ ...wallet, isArchived: true })) });
        await expect(run(p, entryNode())).rejects.toThrow("arquivada");
    });

    it("conta declarada como cartão é buscada como cartão: uma carteira não passa por cartão", async () => {
        const p = ports({ findCard: vi.fn(async () => null) });
        await expect(run(p, entryNode({ accountKind: "CREDIT" }))).rejects.toBeInstanceOf(CardDomainError);
        expect(p.findWallet).not.toHaveBeenCalled();
    });

    it("cartão arquivado não recebe compra", async () => {
        const p = ports({ findCard: vi.fn(async () => ({ ...card, isArchived: true })) });
        await expect(run(p, entryNode({ accountKind: "CREDIT" }))).rejects.toThrow("arquivado");
    });

    // DEC-032 (2): a fatura é recalculada pelo servidor.
    it("com a fatura, a competência é o início do ciclo que o servidor calcula, não o que veio", async () => {
        const p = ports();
        await run(p, entryNode({ accountKind: "CREDIT", competenceDate: "2026-03-10", competenceCycleOfAccount: true }));
        expect(p.findCyclePeriod).toHaveBeenCalledWith(1, 20, "2026-03-10");
        expect(p.createEntry).toHaveBeenCalledWith(1, expect.objectContaining({ dueDate: "2026-03-05", competenceDate: "2026-02-21" }));
    });

    it("fatura que o cartão não tem: recusa, em português, e não grava", async () => {
        const p = ports({ findCyclePeriod: vi.fn(async () => null) });
        await expect(run(p, entryNode({ accountKind: "CREDIT", competenceDate: "1999-01-07", competenceCycleOfAccount: true }))).rejects.toThrow("Fatura não encontrada");
        expect(p.createEntry).not.toHaveBeenCalled();
    });
});

describe("PAY_CYCLE", () => {
    const cycle = { type: "RECURRENCE", id: 40, from: "2026-12-01" };
    const node: PlanNode = {
        id: "payCycle.payment",
        action: "PAY_CYCLE",
        input: { cycle, remaining: 0, total: 3000, amount: 2190, paidOn: "2026-12-30", accountKind: "CREDIT" },
        refs: {},
    };

    it("entrega o pagamento a pay-cycle, sem gravar nada por conta própria", async () => {
        const p = ports();
        expect(await makeNodeHandlers(p).PAY_CYCLE({ node, contextId: 1, ref: () => 20 })).toEqual({ id: 900 });
        expect(p.settleCycle).toHaveBeenCalledWith(1, { cycle, remaining: 0, total: 3000, amount: 2190, paidOn: "2026-12-30", payer: { kind: "CREDIT", id: 20 }, categoryId: null });
        expect(p.createEntry).not.toHaveBeenCalled();
    });

    it("entrega também a categoria escolhida ao pagar", async () => {
        const p = ports();
        const withCategory: PlanNode = { ...node, refs: { category: { kind: "existing", id: 77 } } };
        await makeNodeHandlers(p).PAY_CYCLE({ node: withCategory, contextId: 1, ref: (name) => (name === "category" ? 77 : 20) });
        expect(p.settleCycle).toHaveBeenCalledWith(1, expect.objectContaining({ categoryId: 77 }));
    });
});

describe("CREATE_ONE_TIME_AGREEMENT", () => {
    const run = (p: NodePorts, accountKind: "WALLET" | "CREDIT" | null, nature = "PAY") => {
        const node: PlanNode = {
            id: "createOneTime.agreement",
            action: "CREATE_ONE_TIME_AGREEMENT",
            input: { nature, name: "Conserto", amount: 85000, dueDate: "2027-01-15", accountKind },
            refs: { category: { kind: "existing", id: 77 }, ...(accountKind && { account: { kind: "existing", id: 10 } }) },
        };
        return makeNodeHandlers(p).CREATE_ONE_TIME_AGREEMENT({ node, contextId: 1, ref: (name) => (name === "account" ? 10 : 77) });
    };

    it("cria a conta na categoria, guarda a sugestão e lança a dívida, sem pagamento", async () => {
        const p = ports();
        expect(await run(p, "WALLET")).toEqual({ id: 500 });
        expect(p.createAgreementAccount).toHaveBeenCalledWith(expect.objectContaining({ contextId: 1, parentId: 77, name: "Conserto", type: "PAYABLE" }));
        expect(p.saveSettlementRule).toHaveBeenCalledWith({ agreementId: 60, destinationBalanceId: 10, mode: "AUTO", effectiveFrom: "2027-01-15" });
        expect(p.createEntry).toHaveBeenCalledOnce();
        expect(p.createEntry).toHaveBeenCalledWith(1, expect.objectContaining({
            type: "ACCRUAL", dueDate: "2027-01-15", competenceDate: "2027-01-15",
            movements: [expect.objectContaining({ balanceId: 60, amount: -85000 }), expect.objectContaining({ balanceId: 77, amount: 85000 })],
        }));
    });

    it("sem meio de pagamento não guarda sugestão", async () => {
        const p = ports();
        await run(p, null);
        expect(p.saveSettlementRule).not.toHaveBeenCalled();
        expect(p.findWallet).not.toHaveBeenCalled();
        expect(p.createEntry).toHaveBeenCalledOnce();
    });

    it("confere a conta sugerida antes de gravar qualquer coisa", async () => {
        for (const [kind, port, value] of [["WALLET", "findWallet", null], ["CREDIT", "findCard", { ...card, isArchived: true }]] as const) {
            const p = ports({ [port]: vi.fn(async () => value) });
            await expect(run(p, kind)).rejects.toThrow();
            expect(p.createAgreementAccount).not.toHaveBeenCalled();
        }
    });
});
