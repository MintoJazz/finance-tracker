import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { AGREEMENT_FIXTURE_USERS as USERS, AGREEMENT_FIXTURES as F } from "@/prisma/seed/presets/agreement-fixtures.preset";
import { buildOneTimeAccount } from "../../core/one-time-agreement";
import { AgreementPrismaRepository } from "./agreement-prisma.repository";

afterAll(() => prisma.$disconnect());

async function fixture(name: string, email: string = USERS.owner.email) {
    const member = await prisma.contextMember.findFirstOrThrow({ where: { party: { auth: { email } } } });
    return prisma.balance.findFirstOrThrow({ where: { name, contextId: member.contextId } });
}

/** Roda o trabalho numa transação que sempre é desfeita: o banco é o de desenvolvimento. */
async function rolledBack(work: (tx: Prisma.TransactionClient) => Promise<void>) {
    const rollback = new Error("rollback");
    await assert.rejects(
        prisma.$transaction(async (tx) => {
            await work(tx);
            throw rollback;
        }),
        rollback,
    );
}

const read = (tx: Prisma.TransactionClient, id: number, contextId: number) =>
    new AgreementPrismaRepository(tx).findContract(id, contextId);

describe("contrato: leitura para ajuste", () => {
    it("traz regras e valores em ordem de vigência", async () => {
        const { id, contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            const contract = await read(tx, id, contextId);
            assert.ok(contract);
            assert.deepEqual(contract.rules.map((r) => r.effectiveFrom), F.scheduled.rules.map((r) => r.effectiveFrom));
            assert.deepEqual(contract.amountEntries.map((e) => e.effectiveAt), F.scheduled.amounts.map((a) => a.effectiveAt));
        });
    });

    it("não lê o contrato de outro contexto", async () => {
        const own = await fixture(F.scheduled.name);
        const foreign = await fixture(F.otherContext.name, USERS.other.email);
        await rolledBack(async (tx) => {
            assert.equal(await read(tx, foreign.id, own.contextId), null);
        });
    });
});

describe("contrato: gravações", () => {
    it("cria a conta com o contrato, a regra e o valor numa escrita só", async () => {
        const { contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            const { id: parentId } = await tx.balance.create({ data: { contextId, name: "Categoria do pontual", balanceType: "CATEGORY" } });
            const account = buildOneTimeAccount({ nature: "RECEIVE", name: "Reembolso", amount: 12000, dueDate: "2027-01-31" });
            const { id } = await new AgreementPrismaRepository(tx).createAccount({ ...account, contextId, parentId });
            const saved = await tx.balance.findUniqueOrThrow({ where: { id } });
            assert.deepEqual([saved.name, saved.balanceType, saved.parentId], ["Reembolso", "RECEIVABLE", parentId]);
            const contract = await read(tx, id, contextId);
            assert.ok(contract);
            const [rule] = contract.rules;
            assert.deepEqual(contract, {
                balanceId: id, frequency: "ONCE", interval: 1, startsAt: "2027-01-31", endsAt: "2027-01-31",
                rules: [{ id: rule.id, dueDay: 31, dueMonth: null, closingDay: null, closingMonth: null, effectiveFrom: "2027-01-31" }],
                amountEntries: [{ amount: 12000, effectiveAt: "2027-01-31" }],
            });
        });
    });

    it("uma regra por dia de vigência: a segunda no mesmo dia atualiza", async () => {
        const { id, contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            const repo = new AgreementPrismaRepository(tx);
            const rule = { agreementId: id, effectiveFrom: "2027-05-01", dueMonth: null, closingDay: null, closingMonth: null };
            await repo.saveRule({ ...rule, dueDay: 7 });
            await repo.saveRule({ ...rule, dueDay: 9 });
            const contract = await read(tx, id, contextId);
            assert.equal(contract?.rules.length, F.scheduled.rules.length + 1);
            assert.equal(contract?.rules.find((r) => r.effectiveFrom === rule.effectiveFrom)?.dueDay, 9);
        });
    });

    it("regra de baixa: versiona, regrava no mesmo dia e descarta as versões posteriores", async () => {
        const { id, contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            const repo = new AgreementPrismaRepository(tx);
            const destination = await tx.balance.create({ data: { contextId, name: "Cartão da regra", balanceType: "CREDIT" } });
            const other = await tx.balance.create({ data: { contextId, name: "Outro cartão", balanceType: "CREDIT" } });
            const save = (effectiveFrom: string, destinationBalanceId: number) =>
                repo.saveSettlementRule({ agreementId: id, destinationBalanceId, mode: "AUTO", effectiveFrom });
            const versions = async () =>
                (await tx.settlementRule.findMany({ where: { agreementId: id }, orderBy: { effectiveFrom: "asc" } }))
                    .map((r) => [r.effectiveFrom.toISOString().slice(0, 10), r.destinationBalanceId]);

            await save("2027-05-01", destination.id);
            await save("2027-07-01", other.id);
            assert.deepEqual(await versions(), [["2027-05-01", destination.id], ["2027-07-01", other.id]]);

            await save("2027-07-01", destination.id);
            assert.deepEqual(await versions(), [["2027-05-01", destination.id], ["2027-07-01", destination.id]]);

            await save("2027-06-01", other.id);
            assert.deepEqual(await versions(), [["2027-05-01", destination.id], ["2027-06-01", other.id]]);
        });
    });

    it("o valor é um livro de deltas: cada ajuste acrescenta uma linha", async () => {
        const { id, contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            await new AgreementPrismaRepository(tx).addAmountEntry({ agreementId: id, delta: -500, effectiveAt: new Date(), reason: "Teste" });
            const contract = await read(tx, id, contextId);
            assert.equal(contract?.amountEntries.length, F.scheduled.amounts.length + 1);
        });
    });
});
