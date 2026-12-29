import assert from "node:assert/strict";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { BalanceType, Prisma } from "@/prisma/generated/prisma/client";
import { AgreementPrismaQueries } from "./agreement-prisma.queries";

afterAll(() => prisma.$disconnect());

/** Dois espaços só deste teste, numa transação que sempre é desfeita. */
async function rolledBack(work: (tx: Prisma.TransactionClient, own: number, foreign: number) => Promise<void>) {
    const rollback = new Error("rollback");
    await assert.rejects(
        prisma.$transaction(async (tx) => {
            const own = await tx.financialContext.create({ data: { name: "Próprio" } });
            const foreign = await tx.financialContext.create({ data: { name: "Outro" } });
            await work(tx, own.id, foreign.id);
            throw rollback;
        }),
        rollback,
    );
}

const day = new Date("2026-03-01T00:00:00Z");

const createAccount = (
    tx: Prisma.TransactionClient,
    contextId: number,
    name: string,
    balanceType: BalanceType,
    extra: { parentId?: number; removedAt?: Date; color?: string; isActive?: boolean } = {},
) => {
    const { color, isActive = true, ...data } = extra;
    return tx.balance.create({
        data: {
            contextId,
            name,
            balanceType,
            ...data,
            ...(color && { appearance: { create: { color } } }),
            ...(balanceType !== "CATEGORY" &&
                balanceType !== "WALLET" && {
                    agreement: { create: { startsAt: day, isActive, rules: { create: { dueDay: 10, effectiveFrom: day } } } },
                }),
        },
    });
};

describe("AgreementPrismaQueries.listAgreementAccounts", () => {
    it("traz só contas com contrato do espaço, sem as arquivadas, com regras e datas civis", () =>
        rolledBack(async (tx, own, foreign) => {
            await createAccount(tx, own, "Carteira", "WALLET");
            await createAccount(tx, own, "Arquivada", "PAYABLE", { removedAt: new Date() });
            await createAccount(tx, foreign, "De outro espaço", "PAYABLE");
            await createAccount(tx, own, "Desligada", "PAYABLE", { isActive: false });
            await createAccount(tx, own, "Cartão", "CREDIT", { color: "#111111" });

            const accounts = await new AgreementPrismaQueries(tx).listAgreementAccounts(own);

            expect(accounts).toMatchObject([
                {
                    name: "Desligada", type: "PAYABLE", isEnabled: false, category: null,
                    contract: { frequency: "MONTHLY", startsAt: "2026-03-01", endsAt: null, rules: [{ dueDay: 10, effectiveFrom: "2026-03-01" }] },
                },
                { name: "Cartão", type: "CREDIT", isEnabled: true, color: "#111111", category: null },
            ]);
        }));

    it("sobe pela conta de origem do repasse até a subcategoria e usa a aparência efetiva dela", () =>
        rolledBack(async (tx, own) => {
            const root = await createAccount(tx, own, "Lazer", "CATEGORY", { color: "#222222" });
            const leaf = await createAccount(tx, own, "Eventos", "CATEGORY", { parentId: root.id });
            const payable = await createAccount(tx, own, "Ingressos", "PAYABLE", { parentId: leaf.id });
            await createAccount(tx, own, "Repasse", "RECEIVABLE", { parentId: payable.id });

            const accounts = await new AgreementPrismaQueries(tx).listAgreementAccounts(own);

            const category = { id: leaf.id, name: "Eventos", icon: null, color: "#222222" };
            expect(accounts.map(({ name, color, category }) => ({ name, color, category }))).toEqual([
                { name: "Ingressos", color: "#222222", category },
                { name: "Repasse", color: "#222222", category },
            ]);
        }));
});

describe("AgreementPrismaQueries.listSettlementLinks", () => {
    it("devolve a versão mais recente nos dois sentidos, sem nome nem saldo da outra ponta", () =>
        rolledBack(async (tx, own, foreign) => {
            const payable = await createAccount(tx, own, "Devo", "PAYABLE");
            const card = await createAccount(tx, own, "Cartão", "CREDIT");
            const receivable = await createAccount(tx, foreign, "Credor", "RECEIVABLE");
            await tx.settlementRule.createMany({
                data: [
                    { agreementId: payable.id, destinationBalanceId: card.id, mode: "AUTO", effectiveFrom: day },
                    { agreementId: payable.id, destinationBalanceId: receivable.id, mode: "MANUAL", effectiveFrom: new Date("2026-04-01T00:00:00Z") },
                ],
            });
            const queries = new AgreementPrismaQueries(tx);

            expect(await queries.listSettlementLinks([payable.id, card.id], own)).toEqual([
                { balanceId: payable.id, direction: "OUT", mode: "MANUAL", other: { balanceId: receivable.id, contextId: foreign, type: "RECEIVABLE" } },
            ]);
            expect(await queries.listSettlementLinks([receivable.id], foreign)).toEqual([
                { balanceId: receivable.id, direction: "IN", mode: "MANUAL", other: { balanceId: payable.id, contextId: own, type: "PAYABLE" } },
            ]);
        }));

    it("não devolve vínculo de conta pedida que é de outro espaço", () =>
        rolledBack(async (tx, own, foreign) => {
            const payable = await createAccount(tx, foreign, "Deles", "PAYABLE");
            const card = await createAccount(tx, foreign, "Cartão deles", "CREDIT");
            await tx.settlementRule.create({
                data: { agreementId: payable.id, destinationBalanceId: card.id, mode: "AUTO", effectiveFrom: day },
            });
            const queries = new AgreementPrismaQueries(tx);
            expect(await queries.listSettlementLinks([payable.id, card.id], own)).toEqual([]);
            expect(await queries.listSettlementLinks([], own)).toEqual([]);
        }));
});
