import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { Session } from "@/types/session.types";
import { CategoryPrismaRepository } from "@/domain/categories/infra/repositories/category-prisma.repository";
import { CategoryDomainError } from "@/domain/categories/core/category-errors";
import type { CategoryEntity } from "@/domain/categories/models/category.schema";
import type { InstallmentFormValues } from "../schemas/create-installment.schema";
import type { CreateInstallmentRepositoryDTO } from "@/domain/installments/models/installment-records";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import { makeCreateInstallment } from "./create-installment.use-case";

const session: Session = { contextId: 100, partyId: 5 };
const canManage = { canViewBalances: true, canManageBalances: true };

const category = (id: number, parentId: number | null, overrides: Partial<CategoryEntity> = {}) =>
    ({ id, parentId, contextId: 100, name: `cat-${id}`, removedAt: null, isArchived: false, ...overrides }) as CategoryEntity;

const draft = (name: string) => ({ name, color: "#06B6D4", icon: "Tag" });

const baseInvoice: InstallmentFormValues = {
    name: "Notebook",
    totalAmount: 10000,
    totalInstallments: 3,
    purchaseDate: "2030-11-15",
    paymentMethod: { id: 7, kind: "CREDIT" },
    categoryId: 1,
    newCategory: null,
    subcategoryId: 11,
    newSubcategory: null,
};

function setup(
    options: {
        access?: { canViewBalances: boolean; canManageBalances: boolean } | null;
        categories?: CategoryEntity[];
        cards?: CardEntity[];
        wallets?: WalletEntity[];
        failCreate?: boolean;
        hasNoInvoice?: boolean;
        failCategoryCreate?: Error;
    } = {}
) {
    const calls: string[] = [];
    const created: CreateInstallmentRepositoryDTO[] = [];
    const createdCategories: { contextId: number; data: { parentId?: number | null } }[] = [];
    let committed = false;
    const rules: unknown[] = [];
    const agreementRepo = { saveSettlementRule: async (rule: unknown) => void rules.push(rule) };
    let nextCategoryId = 500;

    const categoryRepo = Object.assign(new CategoryPrismaRepository(), {
        findByIdAndContextId: async (id: number) => {
            calls.push(`find-${id}`);
            return (options.categories ?? []).find((c) => c.id === id) ?? null;
        },
        create: async (contextId: number, data: { parentId?: number | null }) => {
            if (options.failCategoryCreate) throw options.failCategoryCreate;
            calls.push(data.parentId == null ? "create-category" : "create-subcategory");
            createdCategories.push({ contextId, data });
            return { id: nextCategoryId++ };
        },
    } as unknown as Partial<CategoryPrismaRepository>);

    const tx = {
        findCard: async (id: number, contextId: number) => {
            calls.push(`card-${id}@${contextId}`);
            return (options.cards ?? []).find((c) => c.id === id) ?? null;
        },
        findWallet: async (id: number, contextId: number) => {
            calls.push(`wallet-${id}@${contextId}`);
            return (options.wallets ?? []).find((w) => w.id === id) ?? null;
        },
        // Fatura do dia 11 ao dia 10 do mês seguinte.
        findCyclePeriod: async (_cardId: number, date: string) => {
            if (options.hasNoInvoice) return null;
            const [year, month, day] = date.split("-").map(Number);
            const at = (offset: number, dayOfMonth: number) => new Date(Date.UTC(year, month - 1 + offset, dayOfMonth)).toISOString().slice(0, 10);
            return day >= 11 ? { from: at(0, 11), to: at(1, 10) } : { from: at(-1, 11), to: at(0, 10) };
        },
        itemizeInvoices: async (_contextId: number, cardId: number, parts: { day: string; amount: number }[]) => void calls.push(`itemize-${cardId}:${parts.map(({ day, amount }) => `${day}=${amount}`).join(",")}`),
        create: async (data: CreateInstallmentRepositoryDTO) => {
            calls.push("create-installment");
            if (options.failCreate) throw new Error("db down");
            created.push(data);
            return { id: 900, name: data.name };
        },
        resolveSubcategoryId: categoryRepo.resolveSubcategoryId,
        saveSettlementRule: agreementRepo.saveSettlementRule,
    };

    const run = makeCreateInstallment({
        findSpaceAccess: async () => (options.access === undefined ? canManage : options.access),
        runInTransaction: async (work) => {
            const result = await work(tx);
            committed = true;
            return result;
        },
    });

    return {
        useCase: { execute: ({ session, data }: { session: Session; data: InstallmentFormValues }) => run(session, data) },
        calls,
        created,
        rules,
        createdCategories,
        isCommitted: () => committed,
    };
}

const activeCard = (isArchived = false) => ({ id: 7, name: "Nubank", isArchived }) as CardEntity;
const activeWallet = (isArchived = false) => ({ id: 8, name: "Conta", isArchived }) as WalletEntity;
const existingCategories = [category(1, null), category(11, 1)];

describe("CreateInstallment", () => {
    it("falha de acesso ao espaço: devolve o erro e não escreve nada", async () => {
        const { useCase, calls } = setup({ access: null });
        const result = await useCase.execute({ session, data: baseInvoice });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /permissão/i);
        assert.deepEqual(calls, []);
    });

    it("sem canManageBalances: nega e não escreve nada", async () => {
        const { useCase, calls } = setup({
            access: { canViewBalances: true, canManageBalances: false },
        });
        const result = await useCase.execute({ session, data: baseInvoice });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /permissão/i);
        assert.deepEqual(calls, []);
    });

    it("cartão (em fatura) e categoria existentes: valida e cria com o cronograma", async () => {
        const { useCase, calls, created, rules, isCommitted } = setup({
            categories: existingCategories,
            cards: [activeCard()],
        });
        const result = await useCase.execute({ session, data: baseInvoice });

        assert.equal(result.success, true);
        if (result.success) assert.deepEqual(result.data, { id: 900, name: "Notebook" });
        assert.deepEqual(calls, ["card-7@100", "find-1", "find-11", "create-installment"]);
        assert.equal(isCommitted(), true);

        const dto = created[0];
        assert.equal(dto.contextId, 100);
        assert.equal(dto.type, "INVOICE");
        assert.equal(dto.cardId, 7);
        assert.equal(dto.subcategoryId, 11);
        assert.deepEqual(
            dto.schedule.map((s) => [s.date, s.amount]),
            [
                ["2030-11-15", 3333],
                ["2030-12-15", 3333],
                ["2031-01-15", 3334],
            ]
        );
        assert.deepEqual(rules, [
            { agreementId: 900, destinationBalanceId: 7, mode: "AUTO", effectiveFrom: "2030-11-15" },
        ]);
    });

    it("carteira: vira mês a mês, sem cartão, e guarda a carteira como sugestão", async () => {
        const { useCase, calls, created, rules } = setup({ categories: existingCategories, wallets: [activeWallet()] });
        const result = await useCase.execute({
            session,
            data: { ...baseInvoice, paymentMethod: { id: 8, kind: "WALLET" } },
        });

        assert.equal(result.success, true);
        assert.equal(calls[0], "wallet-8@100");
        assert.equal(created[0].cardId, null);
        assert.equal(created[0].type, "MONTHLY");
        assert.deepEqual(rules, [
            { agreementId: 900, destinationBalanceId: 8, mode: "AUTO", effectiveFrom: "2030-11-15" },
        ]);
    });

    it("sem meio de pagamento: vira mês a mês e não grava sugestão", async () => {
        const { useCase, created, rules } = setup({ categories: existingCategories });
        const result = await useCase.execute({ session, data: { ...baseInvoice, paymentMethod: null } });

        assert.equal(result.success, true);
        assert.equal(created[0].type, "MONTHLY");
        assert.equal(created[0].cardId, null);
        assert.deepEqual(rules, []);
    });

    it("sem categoria: aceita mês a mês, e recusa no cartão", async () => {
        const empty = { categoryId: null, subcategoryId: null };
        const monthly = setup({ categories: existingCategories });
        assert.equal((await monthly.useCase.execute({ session, data: { ...baseInvoice, ...empty, paymentMethod: null } })).success, true);
        assert.equal(monthly.created[0].subcategoryId, null);

        const invoice = setup({ categories: existingCategories, cards: [activeCard()] });
        assert.equal((await invoice.useCase.execute({ session, data: { ...baseInvoice, ...empty } })).success, false);
        assert.deepEqual(invoice.created, []);
    });

    it("categoria e subcategoria novas: cria na ordem e usa a subcategoria criada", async () => {
        const { useCase, calls, created, createdCategories } = setup({ cards: [activeCard()] });
        const result = await useCase.execute({
            session,
            data: {
                ...baseInvoice,
                categoryId: null,
                subcategoryId: null,
                newCategory: draft("Eletrônicos"),
                newSubcategory: draft("Notebooks"),
            },
        });

        assert.equal(result.success, true);
        assert.deepEqual(calls, ["card-7@100", "create-category", "create-subcategory", "create-installment"]);
        assert.equal(createdCategories[0].data.parentId, null);
        assert.equal(createdCategories[1].data.parentId, 500);
        assert.equal(created[0].subcategoryId, 501);
    });

    it("cartão ou carteira inexistente ou arquivado: erro de domínio, nada criado e sem commit", async () => {
        const card = baseInvoice.paymentMethod;
        const wallet = { id: 8, kind: "WALLET" as const };
        const cases = [
            { paymentMethod: card, cards: [] },
            { paymentMethod: card, cards: [activeCard(true)] },
            { paymentMethod: wallet, wallets: [] },
            { paymentMethod: wallet, wallets: [activeWallet(true)] },
        ];
        for (const { paymentMethod, ...accounts } of cases) {
            const { useCase, created, createdCategories, isCommitted } = setup({ categories: existingCategories, ...accounts });
            const result = await useCase.execute({ session, data: { ...baseInvoice, paymentMethod } });
            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /não encontrad|arquivad/i);
            assert.equal(created.length, 0);
            assert.equal(createdCategories.length, 0);
            assert.equal(isCommitted(), false);
        }
    });

    it("subcategoria de outra categoria: erro de categoria e nada criado", async () => {
        const { useCase, created } = setup({
            categories: [category(1, null), category(11, 2)],
            cards: [activeCard()],
        });
        const result = await useCase.execute({ session, data: baseInvoice });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /não pertence/i);
        assert.equal(created.length, 0);
    });

    it("CategoryDomainError do repositório vira mensagem para o usuário", async () => {
        const { useCase } = setup({
            cards: [activeCard()],
            failCategoryCreate: new CategoryDomainError("Nome inválido", "EMPTY_NAME"),
        });
        const result = await useCase.execute({
            session,
            data: {
                ...baseInvoice,
                categoryId: null,
                subcategoryId: null,
                newCategory: draft(""),
                newSubcategory: draft("x"),
            },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.equal(result.error, "Nome inválido");
    });

    it("erro de banco: mensagem genérica, sem vazar o texto original e sem commit", async () => {
        const { useCase, isCommitted } = setup({
            categories: existingCategories,
            cards: [activeCard()],
            failCreate: true,
        });
        const result = await useCase.execute({ session, data: baseInvoice });
        assert.equal(result.success, false);
        if (!result.success) {
            assert.match(result.error, /erro interno/i);
            assert.doesNotMatch(result.error, /db down/);
        }
        assert.equal(isCommitted(), false);
    });

    describe("valor e fatura da 1ª parcela", () => {
        const card = { categories: existingCategories, cards: [activeCard()] };
        const firstInvoice = { cardId: 7, from: "2030-12-11", dueDate: "2031-01-17", label: "Janeiro 2031" };

        it("pelo valor da parcela, todas saem com ele", async () => {
            const { useCase, created } = setup(card);
            await useCase.execute({ session, data: { ...baseInvoice, amountMode: "INSTALLMENT_AMOUNT", totalAmount: 1, installmentAmount: 3_333 } });
            assert.deepEqual(created[0].schedule.map(({ amount }) => amount), [3_333, 3_333, 3_333]);
        });

        it("a 1ª parcela vai para a fatura escolhida, as outras seguem dela, e a data da compra fica", async () => {
            const { useCase, created, rules } = setup(card);
            await useCase.execute({ session, data: { ...baseInvoice, firstInvoice } });
            assert.deepEqual(created[0].schedule.map(({ date, purchaseDate }) => [date, purchaseDate]), [
                ["2030-12-15", "2030-11-15"],
                ["2031-01-15", "2030-12-15"],
                ["2031-02-15", "2031-01-15"],
            ]);
            assert.equal((rules[0] as { effectiveFrom: string }).effectiveFrom, "2030-12-15");
        });

        it("ignora a fatura escolhida em outro cartão", async () => {
            const { useCase, created } = setup(card);
            await useCase.execute({ session, data: { ...baseInvoice, firstInvoice: { ...firstInvoice, cardId: 99 } } });
            assert.equal(created[0].schedule[0].date, "2030-11-15");
        });

        it("sem fatura para a data, recusa e não cria", async () => {
            const { useCase, created } = setup({ ...card, hasNoInvoice: true });
            const result = await useCase.execute({ session, data: { ...baseInvoice, firstInvoice } });
            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /Escolha outra fatura/);
            assert.deepEqual(created, []);
        });
    });
});

describe("parcelas que já estão no total da fatura", () => {
    const categories = [category(1, null), category(11, 1)];

    it("tira as parcelas do valor não detalhado antes de lançar", async () => {
        const { useCase, calls } = setup({ cards: [activeCard()], categories });
        assert.equal((await useCase.execute({ session, data: { ...baseInvoice, inInvoiceTotal: true } })).success, true);
        assert.deepEqual(calls.slice(-2), ["itemize-7:2030-11-15=3333,2030-12-15=3333,2031-01-15=3334", "create-installment"]);
    });

    it("sem a opção, não mexe nas faturas", async () => {
        const { useCase, calls } = setup({ cards: [activeCard()], categories });
        await useCase.execute({ session, data: baseInvoice });
        assert.equal(calls.some((call) => call.startsWith("itemize")), false);
    });
});
