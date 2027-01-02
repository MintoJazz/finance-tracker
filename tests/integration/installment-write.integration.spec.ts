import assert from "node:assert/strict";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { afterAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import { Prisma } from "@/prisma/generated/prisma/client";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { bindWalletRepository } from "@/domain/wallets/infra/instances";
import { bindCategoryRepository } from "@/domain/categories/infra/instances";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import { makeAdjustInstallmentDeadlines } from "@/features/adjust-installment-deadlines/use-cases/adjust-installment-deadlines.use-case";
import { makeAdjustInstallmentValues } from "@/features/adjust-installment-values/use-cases/adjust-installment-values.use-case";
import { makeChangeInstallmentCard } from "@/features/change-installment-card/use-cases/change-installment-card.use-case";
import { makeChangeInstallmentCategory } from "@/features/change-installment-category/use-cases/change-installment-category.use-case";
import { makeCreateInstallment } from "@/features/create-installment/use-cases/create-installment.use-case";
import { makeUpdateInstallment } from "@/features/update-installment/use-cases/update-installment.use-case";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { bindCyclePeriodFetcher } from "@/domain/cycles/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { InstallmentPrismaQueries } from "@/domain/installments/infra/repositories/installment-prisma.queries";
import { InstallmentPrismaRepository } from "@/domain/installments/infra/repositories/installment-prisma.repository";

/**
 * Integração do backend de escrita com o banco: cria parcelamentos de ponta a ponta (use-case,
 * repositórios, Prisma) e confere o ledger e o que as views enxergam.
 * Cada caso roda numa transação que SEMPRE sofre rollback.
 */

class Rollback extends Error {}

async function inRollback(fn: (tx: Prisma.TransactionClient) => Promise<void>) {
    try {
        await prisma.$transaction(
            async (tx) => {
                await fn(tx);
                throw new Rollback();
            },
            { timeout: 60_000 }
        );
    } catch (error) {
        if (!(error instanceof Rollback)) throw error;
    }
}

const draft = (name: string) => ({ name, color: "#06B6D4", icon: "Tag" });

async function setup(tx: Prisma.TransactionClient) {
    const context = await tx.financialContext.create({ data: { name: "spec-installment-write" } });
    const card = await tx.balance.create({
        data: {
            contextId: context.id,
            name: "Cartão",
            balanceType: "CREDIT",
            agreement: {
                create: {
                    isActive: true,
                    frequency: "MONTHLY",
                    interval: 1,
                    startsAt: new Date("2020-01-01"),
                    rules: {
                        create: { effectiveFrom: new Date("2020-01-01"), dueDay: 5, closingDay: 28 },
                    },
                },
            },
        },
    });

    const agreements = bindAgreementRepository(tx);
    const installments = bindInstallmentRepository(tx);
    const ports = {
        ...installments,
        lockBalance: bindMovementRepository(tx).lockBalance,
        resolveSubcategoryId: bindCategoryRepository(tx).resolveSubcategoryId,
        findContract: agreements.findContract,
        saveRule: agreements.saveRule,
        deleteRulesAfter: agreements.deleteRulesAfter,
        updateEndsAt: agreements.updateEndsAt,
        addAmountEntry: agreements.addAmountEntry,
        findSettlementRule: agreements.findSettlementRule,
        saveSettlementRule: agreements.saveSettlementRule,
        deleteSettlementRules: agreements.deleteSettlementRules,
        itemizeInvoices: async () => {},
        findWallet: bindWalletRepository(tx).findByIdAndContextId,
        findCyclePeriod: bindCyclePeriodFetcher(tx).findPeriod,
        findCard: bindCardRepository(tx).findByIdAndContextId,
    };
    const deps = {
        findSpaceAccess: async () => ({ canViewBalances: true, canManageBalances: true }),
        runInTransaction: <T>(work: (tx: typeof ports) => Promise<T>) => work(ports),
    };
    /** Os use cases recebem o id junto do formulário. */
    const byId = <TData extends object, TResult>(run: (session: { contextId: number; partyId: number }, input: TData & { id: number }) => TResult) => ({
        execute: ({ session, id, data }: { session: { contextId: number; partyId: number }; id: number; data: Omit<TData, "id"> }) =>
            run(session, { ...data, id } as TData & { id: number }),
    });

    const create = makeCreateInstallment(deps);
    const useCase = {
        execute: ({ session, data }: { session: { contextId: number; partyId: number }; data: InstallmentFormValues }) => create(session, data),
    };
    const updateNameUseCase = byId(makeUpdateInstallment(deps));
    const changeCategoryUseCase = byId(makeChangeInstallmentCategory(deps));
    const changeCardUseCase = byId(makeChangeInstallmentCard(deps));
    const adjustValuesUseCase = byId(makeAdjustInstallmentValues(deps));
    const adjustDeadlinesUseCase = byId(makeAdjustInstallmentDeadlines(deps));
    const session = { contextId: context.id, partyId: 1 };

    const form = (overrides: Partial<InstallmentFormValues>): InstallmentFormValues => ({
        name: "Notebook",
        totalAmount: 10000,
        totalInstallments: 3,
        purchaseDate: "2030-11-15",
        paymentMethod: { id: card.id, kind: "CREDIT" },
        categoryId: null,
        newCategory: draft("Eletrônicos"),
        subcategoryId: null,
        newSubcategory: draft("Notebooks"),
        ...overrides,
    });

    const summary = async (installmentId: number) => {
        const rows = await tx.$queryRaw<
            {
                totalInstallments: number;
                paidInstallments: number;
                installmentAmount: number;
                totalAmount: number;
                cardBalanceId: number | null;
                categoryBalanceId: number | null;
            }[]
        >(
            Prisma.sql`SELECT "totalInstallments", "paidInstallments", "installmentAmount", "totalAmount",
                              "cardBalanceId", "categoryBalanceId"
                       FROM vw_installment_summary WHERE "balanceId" = ${installmentId}`
        );
        assert.equal(rows.length, 1, "o parcelamento deve aparecer na view");
        return rows[0];
    };

    /** Lança e quita a parcela `number` de um parcelamento mês a mês, como o pagamento faz. */
    const pay = async (installmentId: number, number: number, walletId: number) => {
        const parcels = await installments.listParcelsStatus(installmentId, context.id);
        const { amount, refDate } = parcels[number - 1];
        const { name, parentId } = await tx.balance.findUniqueOrThrow({ where: { id: installmentId } });
        const date = new Date(`${refDate}T12:00:00.000Z`);
        const entry = (type: "ACCRUAL" | "SETTLEMENT", description: string, outOf: number, into: number) =>
            tx.entry.create({
                data: {
                    type, description, dueDate: date, competanceDate: date,
                    movements: { create: [{ balanceId: outOf, amount: -amount, direction: "DEBIT" }, { balanceId: into, amount, direction: "CREDIT" }] },
                },
            });
        await entry("ACCRUAL", `${name} (${number}/${parcels.length})`, installmentId, parentId!);
        await entry("SETTLEMENT", `Pagamento parcela ${number}`, walletId, installmentId);
    };

    const entriesOf = (installmentId: number) =>
        tx.entry.findMany({
            where: { movements: { some: { balanceId: installmentId } } },
            include: { movements: true },
            orderBy: { id: "asc" },
        });

    return {
        tx,
        context,
        card,
        useCase,
        updateNameUseCase,
        changeCategoryUseCase,
        changeCardUseCase,
        adjustValuesUseCase,
        adjustDeadlinesUseCase,
        session,
        form,
        summary,
        entriesOf,
        pay,
    };
}

describe("InstallmentPrismaRepository / CreateInstallmentUseCase - integração", () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    it("fatura: cria Balance, Agreement e 2N entries balanceados; a view enxerga o parcelamento", () =>
        inRollback(async (tx) => {
            const { card, useCase, session, form, summary, entriesOf } = await setup(tx);
            const result = await useCase.execute({ session, data: form({}) });
            assert.equal(result.success, true);
            assert.ok(result.success);

            const balance = await tx.balance.findUniqueOrThrow({
                where: { id: result.data.id },
                include: { agreement: { include: { rules: true, amountEntries: true } } },
            });
            assert.equal(balance.balanceType, "INSTALLMENT");
            assert.equal(balance.name, "Notebook");
            assert.ok(balance.parentId != null, "parentId aponta para a subcategoria criada");
            assert.equal(balance.agreement?.frequency, "MONTHLY");
            assert.equal(balance.agreement?.startsAt.toISOString().slice(0, 10), "2030-11-15");
            assert.equal(balance.agreement?.endsAt?.toISOString().slice(0, 10), "2031-01-15");
            assert.equal(balance.agreement?.rules[0].dueDay, 15);
            assert.deepEqual(
                balance.agreement?.amountEntries.map((a) => a.amount).sort((a, b) => a - b),
                [1, 3333]
            );

            // subcategoria criada sob a categoria criada, ambas do tipo CATEGORY
            const sub = await tx.balance.findUniqueOrThrow({ where: { id: balance.parentId! } });
            assert.equal(sub.balanceType, "CATEGORY");
            assert.equal(sub.name, "Notebooks");
            const parent = await tx.balance.findUniqueOrThrow({ where: { id: sub.parentId! } });
            assert.equal(parent.name, "Eletrônicos");

            const entries = await entriesOf(balance.id);
            assert.equal(entries.length, 6);
            assert.deepEqual(
                entries.map((e) => e.type),
                ["ACCRUAL", "TRANSFER", "ACCRUAL", "TRANSFER", "ACCRUAL", "TRANSFER"]
            );
            for (const entry of entries) {
                assert.equal(entry.movements.length, 2);
                assert.equal(entry.movements.reduce((acc, m) => acc + m.amount, 0), 0);
            }
            assert.deepEqual(
                entries.filter((e) => e.type === "TRANSFER").map((e) => e.dueDate.toISOString()),
                ["2030-11-15T12:00:00.000Z", "2030-12-15T12:00:00.000Z", "2031-01-15T12:00:00.000Z"]
            );

            const row = await summary(balance.id);
            assert.equal(row.totalInstallments, 3);
            assert.equal(row.paidInstallments, 0);
            assert.equal(row.installmentAmount, 3333);
            assert.equal(row.totalAmount, 10000);
            assert.equal(row.cardBalanceId, card.id);
            assert.equal(row.categoryBalanceId, balance.parentId);
        }));

    it("mês a mês: nada é lançado ao criar; as parcelas saem do contrato, com ou sem categoria", () =>
        inRollback(async (tx) => {
            const { useCase, session, form, summary, entriesOf } = await setup(tx);
            const result = await useCase.execute({
                session,
                data: form({ paymentMethod: null }),
            });
            assert.equal(result.success, true);
            assert.ok(result.success);

            const entries = await entriesOf(result.data.id);
            assert.equal(entries.length, 0);

            const row = await summary(result.data.id);
            assert.equal(row.cardBalanceId, null);
            assert.equal(row.totalInstallments, 3);
            assert.equal(row.totalAmount, 10000);
            assert.equal(row.paidInstallments, 0);

            const empty = { categoryId: null, newCategory: null, subcategoryId: null, newSubcategory: null };
            const unclassified = await useCase.execute({ session, data: form({ paymentMethod: null, ...empty }) });
            assert.ok(unclassified.success);
            assert.equal((await summary(unclassified.data.id)).categoryBalanceId, null);
            assert.equal((await summary(unclassified.data.id)).totalAmount, 10000);
            assert.equal((await useCase.execute({ session, data: form(empty) })).success, false, "no cartão a categoria é exigida");
        }));

    it("o limite do cartão passa a refletir o total e a fatura reconhece as parcelas", () =>
        inRollback(async (tx) => {
            const { card, useCase, session, form } = await setup(tx);
            const result = await useCase.execute({ session, data: form({}) });
            assert.equal(result.success, true);

            const grouped = await tx.movement.aggregate({
                where: { balanceId: card.id },
                _sum: { amount: true },
            });
            assert.equal(grouped._sum.amount, -10000);
        }));

    it("cartão arquivado: erro e nada é gravado", () =>
        inRollback(async (tx) => {
            const { card, useCase, session, form } = await setup(tx);
            await tx.balance.update({ where: { id: card.id }, data: { removedAt: new Date() } });

            const result = await useCase.execute({ session, data: form({}) });
            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /arquivado/i);
            assert.equal(await tx.balance.count({ where: { balanceType: "INSTALLMENT", contextId: session.contextId } }), 0);
        }));

    it("cartão de outro contexto não é aceito", () =>
        inRollback(async (tx) => {
            const { useCase, session, form } = await setup(tx);
            const other = await tx.financialContext.create({ data: { name: "spec-outro-contexto" } });
            const foreignCard = await tx.balance.create({
                data: { contextId: other.id, name: "Cartão alheio", balanceType: "CREDIT" },
            });

            const result = await useCase.execute({ session, data: form({ paymentMethod: { id: foreignCard.id, kind: "CREDIT" } }) });
            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /não encontrado/i);
        }));

    it("120 parcelas em fatura (240 entries) cabem numa transação", () =>
        inRollback(async (tx) => {
            const { useCase, session, form, summary, entriesOf } = await setup(tx);
            const result = await useCase.execute({
                session,
                data: form({ totalAmount: 1200000, totalInstallments: 120 }),
            });
            assert.equal(result.success, true);
            assert.ok(result.success);

            assert.equal((await entriesOf(result.data.id)).length, 240);
            const row = await summary(result.data.id);
            assert.equal(row.totalInstallments, 120);
            assert.equal(row.totalAmount, 1200000);
        }), 30_000);

    it("carteira: mês a mês com a sugestão gravada; a edição troca e tira", () =>
        inRollback(async (tx) => {
            const { useCase, updateNameUseCase, changeCardUseCase, card, session, form } = await setup(tx);
            const wallet = (name: string) => tx.balance.create({ data: { contextId: session.contextId, name, balanceType: "WALLET", appearance: { create: {} } } });
            const [first, second] = [await wallet("Conta"), await wallet("Reserva")];
            const created = await useCase.execute({ session, data: form({ paymentMethod: { id: first.id, kind: "WALLET" } }) });
            assert.ok(created.success);
            const { id } = created.data;
            const read = () => new InstallmentPrismaQueries({ toSubcategoryOption, listParcelsStatus: bindInstallmentRepository(tx).listParcelsStatus }, tx).findInstallmentById(id, session.contextId);

            const before = await read();
            assert.equal(before?.type, "MONTHLY");
            assert.equal(before?.card, null);
            assert.equal(before?.wallet?.name, "Conta");

            const changeCard = await changeCardUseCase.execute({ session, id, data: { cardId: card.id } });
            assert.equal(changeCard.success, false);

            for (const [walletId, name] of [[second.id, "Reserva"], [null, undefined]] as const) {
                const result = await updateNameUseCase.execute({ session, id, data: { name: "Notebook", syncEntryDescriptions: false, walletId } });
                assert.equal(result.success, true);
                assert.equal((await read())?.wallet?.name, name);
            }
        }));

    it("renomear com syncEntryDescriptions=true atualiza Balance + ACCRUAL/TRANSFER preservando (k/N) e sem mexer em SETTLEMENT", () =>
        inRollback(async (tx) => {
            const { useCase, updateNameUseCase, session, form, entriesOf, pay } = await setup(tx);
            const created = await useCase.execute({
                session,
                data: form({ paymentMethod: null, name: "Notebook" }),
            });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const wallet = await tx.balance.create({
                data: { contextId: session.contextId, name: "Carteira", balanceType: "WALLET" },
            });

            await pay(created.data.id, 1, wallet.id);

            const updated = await updateNameUseCase.execute({
                session,
                id: created.data.id,
                data: { name: "MacBook Pro", syncEntryDescriptions: true },
            });
            assert.equal(updated.success, true);
            assert.ok(updated.success);

            assert.equal(updated.data.name, "MacBook Pro");
            assert.equal(updated.data.updatedEntriesCount, 1);

            const balance = await tx.balance.findUniqueOrThrow({ where: { id: created.data.id } });
            assert.equal(balance.name, "MacBook Pro");

            const entries = await entriesOf(created.data.id);
            assert.deepEqual(
                entries.filter((e) => e.type === "ACCRUAL").map((e) => e.description),
                ["MacBook Pro (1/3)"]
            );
            assert.equal(
                entries.find((e) => e.type === "SETTLEMENT")?.description,
                "Pagamento parcela 1"
            );
        }));

    it("renomear com syncEntryDescriptions=false atualiza apenas Balance.name", () =>
        inRollback(async (tx) => {
            const { useCase, updateNameUseCase, session, form, entriesOf } = await setup(tx);
            const created = await useCase.execute({
                session,
                data: form({ name: "Notebook" }),
            });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const updated = await updateNameUseCase.execute({
                session,
                id: created.data.id,
                data: { name: "MacBook", syncEntryDescriptions: false },
            });
            assert.equal(updated.success, true);
            assert.ok(updated.success);
            assert.equal(updated.data.updatedEntriesCount, 0);

            const balance = await tx.balance.findUniqueOrThrow({ where: { id: created.data.id } });
            assert.equal(balance.name, "MacBook");

            const entries = await entriesOf(created.data.id);
            assert.ok(entries.every((e) => e.description.startsWith("Notebook (")));
        }));

    it("trocar categoria com scope=ALL atualiza Balance.parentId e todas as pernas CATEGORY dos ACCRUALs", () =>
        inRollback(async (tx) => {
            const { useCase, changeCategoryUseCase, session, form, summary, entriesOf } =
                await setup(tx);
            const created = await useCase.execute({ session, data: form({}) });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const result = await changeCategoryUseCase.execute({
                session,
                id: created.data.id,
                data: {
                    categoryId: null,
                    newCategory: draft("Trabalho"),
                    subcategoryId: null,
                    newSubcategory: draft("Equipamentos"),
                    scope: "ALL",
                },
            });
            assert.equal(result.success, true);
            assert.ok(result.success);

            assert.equal(result.data.updatedEntriesCount, 3);
            const installmentId = created.data.id;
            const newSubId = result.data.subcategoryId;

            const row = await summary(installmentId);
            assert.equal(row.categoryBalanceId, newSubId);

            const accruals = (await entriesOf(installmentId)).filter((e) => e.type === "ACCRUAL");
            assert.equal(accruals.length, 3);
            for (const entry of accruals) {
                const catLeg = entry.movements.find((m) => m.balanceId !== installmentId);
                assert.equal(catLeg?.balanceId, newSubId);
                assert.equal(entry.movements.reduce((acc, m) => acc + m.amount, 0), 0);
            }
        }));

    it("trocar categoria com scope=OPEN_ONLY preserva categoria nas parcelas pagas/consolidadas e reclassifica só as em aberto", () =>
        inRollback(async (tx) => {
            const { useCase, changeCategoryUseCase, session, form, summary, entriesOf, pay } =
                await setup(tx);
            const created = await useCase.execute({
                session,
                data: form({ paymentMethod: null }),
            });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const initialBalance = await tx.balance.findUniqueOrThrow({
                where: { id: created.data.id },
            });
            const oldSubId = initialBalance.parentId!;

            const wallet = await tx.balance.create({
                data: { contextId: session.contextId, name: "Carteira", balanceType: "WALLET" },
            });

            // Paga a 1ª parcela (2030-11-15) → fica consolidada
            await pay(created.data.id, 1, wallet.id);

            const result = await changeCategoryUseCase.execute({
                session,
                id: created.data.id,
                data: {
                    categoryId: null,
                    newCategory: draft("Casa"),
                    subcategoryId: null,
                    newSubcategory: draft("Escritório"),
                    scope: "OPEN_ONLY",
                },
            });
            assert.equal(result.success, true);
            assert.ok(result.success);

            assert.equal(result.data.updatedEntriesCount, 0);
            const newSubId = result.data.subcategoryId;

            const row = await summary(created.data.id);
            assert.equal(row.categoryBalanceId, newSubId);

            const accruals = (await entriesOf(created.data.id)).filter((e) => e.type === "ACCRUAL");
            assert.equal(accruals.length, 1);
            const catIdsByParcel = accruals.map(
                (e) => e.movements.find((m) => m.balanceId !== created.data.id)?.balanceId
            );
            assert.deepEqual(catIdsByParcel, [oldSubId]);

            // A 2ª, lançada depois da troca, já nasce na categoria nova
            await pay(created.data.id, 2, wallet.id);
            const second = (await entriesOf(created.data.id)).filter((e) => e.type === "ACCRUAL").at(-1);
            assert.ok(second?.movements.some((m) => m.balanceId === newSubId));
        }));

    it("listParcelsStatus: installmentId de outro contexto retorna vazio", () =>
        inRollback(async (tx) => {
            const { useCase, session, form } = await setup(tx);
            const created = await useCase.execute({ session, data: form({}) });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const otherContext = await tx.financialContext.create({
                data: { name: "spec-installment-other-context" },
            });

            const repo = new InstallmentPrismaRepository(tx);
            const ownParcels = await repo.listParcelsStatus(created.data.id, session.contextId);
            assert.equal(ownParcels.length, 3);

            const foreignParcels = await repo.listParcelsStatus(created.data.id, otherContext.id);
            assert.deepEqual(foreignParcels, []);
        }));

    it("trocar cartão migra somente parcelas em aberto via REVERSAL + novo TRANSFER, preservando consolidadas e atualizando saldos e view", () =>
        inRollback(async (tx) => {
            const { card, useCase, changeCardUseCase, session, form, summary, entriesOf } =
                await setup(tx);
            const created = await useCase.execute({ session, data: form({}) });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const newCard = await tx.balance.create({
                data: {
                    contextId: session.contextId,
                    name: "Cartão Novo",
                    balanceType: "CREDIT",
                    agreement: {
                        create: {
                            isActive: true,
                            frequency: "MONTHLY",
                            interval: 1,
                            startsAt: new Date("2020-01-01"),
                            rules: {
                                create: {
                                    effectiveFrom: new Date("2020-01-01"),
                                    dueDay: 10,
                                    closingDay: 28,
                                },
                            },
                        },
                    },
                },
            });

            const wallet = await tx.balance.create({
                data: { contextId: session.contextId, name: "Carteira", balanceType: "WALLET" },
            });

            // Liquida a fatura da 1ª parcela (2030-11-15, valor 3333) no cartão antigo → 1ª parcela consolidada
            await tx.entry.create({
                data: {
                    description: "Pagamento fatura Nov/2030",
                    type: "SETTLEMENT",
                    dueDate: new Date("2030-11-20T12:00:00.000Z"),
                    competanceDate: new Date("2030-11-20T12:00:00.000Z"),
                    movements: {
                        create: [
                            { balanceId: card.id, amount: 3333, direction: "CREDIT" },
                            { balanceId: wallet.id, amount: -3333, direction: "DEBIT" },
                        ],
                    },
                },
            });

            const result = await changeCardUseCase.execute({
                session,
                id: created.data.id,
                data: { cardId: newCard.id },
            });
            assert.equal(result.success, true);
            assert.ok(result.success);

            assert.equal(result.data.cardId, newCard.id);
            assert.equal(result.data.updatedEntriesCount, 2);

            // Todos os entries do parcelamento mantêm soma zero e 2 pernas (DIR-DB-024)
            const entries = await entriesOf(created.data.id);
            for (const entry of entries) {
                assert.equal(entry.movements.length, 2);
                assert.equal(
                    entry.movements.reduce((acc, m) => acc + m.amount, 0),
                    0
                );
            }

            // 2 REVERSALs criados (append-only, DIR-DB-029)
            const reversals = entries.filter((e) => e.type === "REVERSAL");
            assert.equal(reversals.length, 2);
            assert.ok(reversals.every((r) => r.reversesEntryId !== null));

            // Saldo do cartão antigo: -10000 + 3333 (settlement) + 6667 (reversals) = 0
            const oldCardSum = await tx.movement.aggregate({
                where: { balanceId: card.id },
                _sum: { amount: true },
            });
            assert.equal(oldCardSum._sum.amount, 0);

            // Saldo do cartão novo: -(3333 + 3334) = -6667
            const newCardSum = await tx.movement.aggregate({
                where: { balanceId: newCard.id },
                _sum: { amount: true },
            });
            assert.equal(newCardSum._sum.amount, -6667);

            // View enxerga o novo cartão como cardBalanceId e mantém contagens intactas
            const row = await summary(created.data.id);
            assert.equal(row.cardBalanceId, newCard.id);
            assert.equal(row.totalInstallments, 3);
            assert.equal(row.paidInstallments, 1);

            // Idempotência: enviar o mesmo cartão novamente não cria novos REVERSALs
            const repeat = await changeCardUseCase.execute({
                session,
                id: created.data.id,
                data: { cardId: newCard.id },
            });
            assert.equal(repeat.success, true);
            assert.ok(repeat.success);
            assert.equal(repeat.data.updatedEntriesCount, 0);
            assert.equal(
                (await entriesOf(created.data.id)).filter((e) => e.type === "REVERSAL").length,
                2
            );
        }));

    it("trocar cartão com fatura futura paga adiantada deixa essa parcela no cartão antigo", () =>
        inRollback(async (tx) => {
            const { card, useCase, changeCardUseCase, session, form, entriesOf } = await setup(tx);
            const created = await useCase.execute({ session, data: form({}) });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const newCard = await tx.balance.create({
                data: {
                    contextId: session.contextId,
                    name: "Cartão Novo",
                    balanceType: "CREDIT",
                    agreement: {
                        create: {
                            startsAt: new Date("2020-01-01"),
                            rules: { create: { effectiveFrom: new Date("2020-01-01"), dueDay: 10, closingDay: 28 } },
                        },
                    },
                },
            });
            const wallet = await tx.balance.create({
                data: { contextId: session.contextId, name: "Carteira", balanceType: "WALLET" },
            });

            // Paga a fatura da 2ª parcela (dez/2030); a 1ª (nov/2030) continua em aberto
            await tx.entry.create({
                data: {
                    description: "Pagamento adiantado Dez/2030",
                    type: "SETTLEMENT",
                    dueDate: new Date("2030-12-20T12:00:00.000Z"),
                    competanceDate: new Date("2030-12-20T12:00:00.000Z"),
                    movements: {
                        create: [
                            { balanceId: card.id, amount: 3333, direction: "CREDIT" },
                            { balanceId: wallet.id, amount: -3333, direction: "DEBIT" },
                        ],
                    },
                },
            });

            const result = await changeCardUseCase.execute({
                session,
                id: created.data.id,
                data: { cardId: newCard.id },
            });
            assert.equal(result.success, true);
            assert.ok(result.success);
            assert.equal(result.data.updatedEntriesCount, 2);

            const reversed = new Set(
                (await entriesOf(created.data.id)).map((e) => e.reversesEntryId).filter(Boolean)
            );
            const liveCards = (await entriesOf(created.data.id))
                .filter((e) => e.type === "TRANSFER" && !reversed.has(e.id))
                .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
                .map((e) => e.movements.find((m) => m.amount < 0)!.balanceId);
            assert.deepEqual(liveCards, [newCard.id, card.id, newCard.id]);

            // A regra declara o cartão novo desde a 1ª parcela em aberto; a adiantada é fato do razão
            const rules = await tx.settlementRule.findMany({ where: { agreementId: created.data.id } });
            assert.deepEqual(
                rules.map((r) => [r.effectiveFrom.toISOString().slice(0, 10), r.destinationBalanceId, r.mode]),
                [["2030-11-15", newCard.id, "AUTO"]]
            );
        }));

    it("trocar cartão rejeita parcelamento Mês a Mês e cartão de outro contexto", () =>
        inRollback(async (tx) => {
            const { card, useCase, changeCardUseCase, session, form } = await setup(tx);

            const monthly = await useCase.execute({
                session,
                data: form({ paymentMethod: null }),
            });
            assert.equal(monthly.success, true);
            assert.ok(monthly.success);

            const monthlyRes = await changeCardUseCase.execute({
                session,
                id: monthly.data.id,
                data: { cardId: card.id },
            });
            assert.equal(monthlyRes.success, false);
            if (!monthlyRes.success) assert.match(monthlyRes.error, /fatura/i);

            const invoice = await useCase.execute({ session, data: form({}) });
            assert.equal(invoice.success, true);
            assert.ok(invoice.success);

            const otherContext = await tx.financialContext.create({
                data: { name: "spec-change-card-foreign" },
            });
            const foreignCard = await tx.balance.create({
                data: {
                    contextId: otherContext.id,
                    name: "Cartão alheio",
                    balanceType: "CREDIT",
                },
            });

            const foreignRes = await changeCardUseCase.execute({
                session,
                id: invoice.data.id,
                data: { cardId: foreignCard.id },
            });
            assert.equal(foreignRes.success, false);
            if (!foreignRes.success) assert.match(foreignRes.error, /não encontrado/i);
        }));

    it("ajustar valores em fatura com 1 consolidada: estorna abertas via REVERSAL, cria novos ACCRUAL/TRANSFER e atualiza cartão, view e Agreement", () =>
        inRollback(async (tx) => {
            const { card, useCase, adjustValuesUseCase, session, form, summary, entriesOf } =
                await setup(tx);
            const created = await useCase.execute({
                session,
                data: form({ totalAmount: 10000, totalInstallments: 3 }),
            });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const wallet = await tx.balance.create({
                data: { contextId: session.contextId, name: "Carteira", balanceType: "WALLET" },
            });

            // Liquida a fatura da 1ª parcela (3333) → 1ª parcela consolidada
            await tx.entry.create({
                data: {
                    description: "Pagamento fatura Nov/2030",
                    type: "SETTLEMENT",
                    dueDate: new Date("2030-11-20T12:00:00.000Z"),
                    competanceDate: new Date("2030-11-20T12:00:00.000Z"),
                    movements: {
                        create: [
                            { balanceId: card.id, amount: 3333, direction: "CREDIT" },
                            { balanceId: wallet.id, amount: -3333, direction: "DEBIT" },
                        ],
                    },
                },
            });

            // Novo total 13333 em 4x (1 consolidada de 3333 + 3 abertas somando 10000: 3333, 3333, 3334)
            const adjusted = await adjustValuesUseCase.execute({
                session,
                id: created.data.id,
                data: {
                    totalInstallments: 4,
                    editMode: "TOTAL_AMOUNT",
                    installmentAmount: 3333,
                    totalAmount: 13333,
                },
            });
            assert.equal(adjusted.success, true);
            assert.ok(adjusted.success);

            // Parcela 2 já valia 3333 (inalterada), parcela 3 mudou 3334->3333 (1 update), parcela 4 adicionada (1 add)
            assert.deepEqual(adjusted.data, {
                id: created.data.id,
                totalInstallments: 4,
                totalAmount: 13333,
                updatedCount: 1,
                addedCount: 1,
                cancelledCount: 0,
            });

            const entries = await entriesOf(created.data.id);
            for (const entry of entries) {
                assert.equal(entry.movements.length, 2);
                assert.equal(
                    entry.movements.reduce((acc, m) => acc + m.amount, 0),
                    0
                );
            }

            // 2 REVERSALs (1 ACCRUAL + 1 TRANSFER da parcela 3 alterada)
            const reversals = entries.filter((e) => e.type === "REVERSAL");
            assert.equal(reversals.length, 2);

            // Saldo do cartão: -13333 (total) + 3333 (settlement fatura 1) = -10000
            const cardSum = await tx.movement.aggregate({
                where: { balanceId: card.id },
                _sum: { amount: true },
            });
            assert.equal(cardSum._sum.amount, -10000);

            const row = await summary(created.data.id);
            assert.equal(row.totalInstallments, 4);
            assert.equal(row.paidInstallments, 1);
            assert.equal(row.totalAmount, 13333);
            assert.equal(row.cardBalanceId, card.id);

            const agreement = await tx.agreement.findUniqueOrThrow({
                where: { balanceId: created.data.id },
            });
            assert.equal(agreement.endsAt?.toISOString().slice(0, 10), "2031-02-15");

            // Livro de valores: só deltas acrescentados, a soma em cada data é o novo valor da parcela
            const amounts = await tx.agreementAmountEntry.findMany({
                where: { agreementId: created.data.id },
                orderBy: [{ effectiveAt: "asc" }, { id: "asc" }],
            });
            assert.deepEqual(
                amounts.map((a) => [a.effectiveAt.toISOString().slice(0, 10), a.amount]),
                [["2030-11-15", 3333], ["2031-01-15", 1], ["2031-01-15", -1], ["2031-02-15", 1]]
            );

            // Idempotência: reenviar os mesmos valores não cria novos REVERSALs
            const repeat = await adjustValuesUseCase.execute({
                session,
                id: created.data.id,
                data: {
                    totalInstallments: 4,
                    editMode: "TOTAL_AMOUNT",
                    installmentAmount: 3333,
                    totalAmount: 13333,
                },
            });
            assert.equal(repeat.success, true);
            assert.ok(repeat.success);
            assert.equal(repeat.data.updatedCount, 0);
            assert.equal(repeat.data.addedCount, 0);
            assert.equal(repeat.data.cancelledCount, 0);
            assert.equal(
                (await entriesOf(created.data.id)).filter((e) => e.type === "REVERSAL").length,
                2
            );
        }));

    it("ajustar valores reduzindo até o consolidado (targetOpenCount = 0) estorna todas as abertas e quita na view", () =>
        inRollback(async (tx) => {
            const { card, useCase, adjustValuesUseCase, session, form, summary, entriesOf } =
                await setup(tx);
            const created = await useCase.execute({
                session,
                data: form({ totalAmount: 9000, totalInstallments: 3 }),
            });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const wallet = await tx.balance.create({
                data: { contextId: session.contextId, name: "Carteira", balanceType: "WALLET" },
            });

            // Liquida 1ª fatura (3000) → 1 consolidada
            await tx.entry.create({
                data: {
                    description: "Pagamento fatura 1",
                    type: "SETTLEMENT",
                    dueDate: new Date("2030-11-20T12:00:00.000Z"),
                    competanceDate: new Date("2030-11-20T12:00:00.000Z"),
                    movements: {
                        create: [
                            { balanceId: card.id, amount: 3000, direction: "CREDIT" },
                            { balanceId: wallet.id, amount: -3000, direction: "DEBIT" },
                        ],
                    },
                },
            });

            const reduced = await adjustValuesUseCase.execute({
                session,
                id: created.data.id,
                data: {
                    totalInstallments: 1,
                    editMode: "INSTALLMENT_AMOUNT",
                    installmentAmount: 3000,
                    totalAmount: 3000,
                },
            });
            assert.equal(reduced.success, true);
            assert.ok(reduced.success);
            assert.deepEqual(reduced.data, {
                id: created.data.id,
                totalInstallments: 1,
                totalAmount: 3000,
                updatedCount: 0,
                addedCount: 0,
                cancelledCount: 2,
            });

            // 4 REVERSALs (2 ACCRUAL + 2 TRANSFER cancelados)
            const entries = await entriesOf(created.data.id);
            assert.equal(entries.filter((e) => e.type === "REVERSAL").length, 4);

            // Cartão zerado (-9000 + 3000 settlement + 6000 reversals = 0)
            const cardSum = await tx.movement.aggregate({
                where: { balanceId: card.id },
                _sum: { amount: true },
            });
            assert.equal(cardSum._sum.amount, 0);

            const row = await summary(created.data.id);
            assert.equal(row.totalInstallments, 1);
            assert.equal(row.paidInstallments, 1);
            assert.equal(row.totalAmount, 3000);

            const agreement = await tx.agreement.findUniqueOrThrow({
                where: { balanceId: created.data.id },
            });
            assert.equal(agreement.endsAt?.toISOString().slice(0, 10), "2030-11-15");
        }));
});

describe("InstallmentPrismaRepository / AdjustInstallmentDeadlinesUseCase - integração", () => {
    it("mês a mês: versiona CycleRule a partir da 1ª parcela em aberto, atualiza Agreement.endsAt e reflete na view sem mutar Entry", () =>
        inRollback(async (tx) => {
            const { context, useCase, adjustDeadlinesUseCase, session, form, entriesOf } =
                await setup(tx);

            const wallet = await tx.balance.create({
                data: { contextId: context.id, name: "Carteira", balanceType: "WALLET" },
            });

            // 3 parcelas: 2031-01-10, 2031-02-10, 2031-03-10
            const created = await useCase.execute({
                session,
                data: form({
                    paymentMethod: null,
                    name: "Curso",
                    totalAmount: 30000,
                    totalInstallments: 3,
                    purchaseDate: "2031-01-10",
                }),
            });
            assert.equal(created.success, true);
            assert.ok(created.success);

            // Quita a 1ª parcela (2031-01-10)
            await tx.entry.create({
                data: {
                    description: "Pagamento 1/3",
                    type: "SETTLEMENT",
                    dueDate: new Date("2031-01-10T12:00:00.000Z"),
                    competanceDate: new Date("2031-01-10T12:00:00.000Z"),
                    movements: {
                        create: [
                            { balanceId: wallet.id, amount: -10000, direction: "DEBIT" },
                            { balanceId: created.data.id, amount: 10000, direction: "CREDIT" },
                        ],
                    },
                },
            });

            const entriesBefore = await entriesOf(created.data.id);

            // Regra agendada na cauda aberta: o ajuste a remove
            await tx.cycleRule.create({
                data: { agreementId: created.data.id, effectiveFrom: new Date("2031-03-10"), dueDay: 5 },
            });

            const adjusted = await adjustDeadlinesUseCase.execute({
                session,
                id: created.data.id,
                data: { dueDay: 31 },
            });
            assert.equal(adjusted.success, true);
            assert.ok(adjusted.success);

            assert.deepEqual(adjusted.data, {
                id: created.data.id,
                dueDay: 31,
                effectiveFrom: "2031-02-10",
                affectedCount: 2,
                newNextDueDate: "2031-02-28",
                newEndsAt: "2031-03-31",
            });

            // Regra histórica da 1ª parcela preservada + nova regra criada em 2031-02-10 (DIR-DB-018)
            const agreement = await tx.agreement.findUniqueOrThrow({
                where: { balanceId: created.data.id },
                include: { rules: { orderBy: { effectiveFrom: "asc" } } },
            });
            assert.equal(agreement.rules.length, 2);
            assert.equal(agreement.rules[0].effectiveFrom.toISOString().slice(0, 10), "2031-01-10");
            assert.equal(agreement.rules[0].dueDay, 10);
            assert.equal(agreement.rules[1].effectiveFrom.toISOString().slice(0, 10), "2031-02-10");
            assert.equal(agreement.rules[1].dueDay, 31);
            assert.equal(agreement.endsAt?.toISOString().slice(0, 10), "2031-03-31");

            // Nenhum Entry criado ou alterado (ledger intacto, DIR-DB-029)
            const entriesAfter = await entriesOf(created.data.id);
            assert.equal(entriesAfter.length, entriesBefore.length);
            assert.deepEqual(
                entriesAfter.map((e) => ({ id: e.id, due: e.dueDate.toISOString() })),
                entriesBefore.map((e) => ({ id: e.id, due: e.dueDate.toISOString() }))
            );

            // View reflete nextDueDate (clamp fev/28) e endsAt (mar/31) preservando firstDueDate
            const [viewRow] = await tx.$queryRaw<
                { firstDueDate: Date | null; nextDueDate: Date | null; endsAt: Date | null }[]
            >(
                Prisma.sql`SELECT "firstDueDate", "nextDueDate", "endsAt"
                           FROM vw_installment_summary WHERE "balanceId" = ${created.data.id}`
            );
            assert.equal(viewRow.firstDueDate?.toISOString().slice(0, 10), "2031-01-10");
            assert.equal(viewRow.nextDueDate?.toISOString().slice(0, 10), "2031-02-28");
            assert.equal(viewRow.endsAt?.toISOString().slice(0, 10), "2031-03-31");
        }));

    it("fatura: rejeita ajuste de dia de vencimento", () =>
        inRollback(async (tx) => {
            const { useCase, adjustDeadlinesUseCase, session, form } = await setup(tx);
            const created = await useCase.execute({
                session,
                data: form({}),
            });
            assert.equal(created.success, true);
            assert.ok(created.success);

            const result = await adjustDeadlinesUseCase.execute({
                session,
                id: created.data.id,
                data: { dueDay: 20 },
            });
            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /mês a mês/i);
        }));
});

describe("transação da criação de parcelamento", () => {
    it("é desfeita por inteiro quando o trabalho falha (opções de tempo válidas)", async () => {
        const runInTransaction = makeRunInTransaction(bindInstallmentRepository, { maxWait: 10_000, timeout: 30_000 }, prisma);
        const context = await prisma.financialContext.create({ data: { name: "spec-uow-rollback" } });
        try {
            const category = await prisma.balance.create({
                data: { contextId: context.id, name: "Cat", balanceType: "CATEGORY" },
            });
            await assert.rejects(
                runInTransaction(async (installments) => {
                    await installments.create({
                        contextId: context.id,
                        name: "Será desfeito",
                        type: "MONTHLY",
                        subcategoryId: category.id,
                        cardId: null,
                        schedule: [
                            { number: 1, date: "2030-11-15", amount: 100 },
                            { number: 2, date: "2030-12-15", amount: 100 },
                        ],
                    });
                    throw new Error("falha no meio");
                }),
                /falha no meio/
            );
            // o Balance INSTALLMENT criado dentro da transação não pode ter sobrado
            assert.equal(
                await prisma.balance.count({ where: { contextId: context.id, balanceType: "INSTALLMENT" } }),
                0
            );
        } finally {
            await prisma.balance.deleteMany({ where: { contextId: context.id } });
            await prisma.financialContext.delete({ where: { id: context.id } });
        }
    });
});
