import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { AGREEMENT_FIXTURE_USERS as USERS, AGREEMENT_FIXTURES as F } from "@/prisma/seed/presets/agreement-fixtures.preset";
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

    it("o valor é um livro de deltas: cada ajuste acrescenta uma linha", async () => {
        const { id, contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            await new AgreementPrismaRepository(tx).addAmountEntry({ agreementId: id, delta: -500, effectiveAt: new Date(), reason: "Teste" });
            const contract = await read(tx, id, contextId);
            assert.equal(contract?.amountEntries.length, F.scheduled.amounts.length + 1);
        });
    });
});
