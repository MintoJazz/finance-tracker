import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";
import { CardPrismaRepository } from "@/domain/cards/infra/repositories/card-prisma.repository";
import { prisma } from "@/lib/server/prisma";
import { AgreementAdjustmentPrismaRepository } from "@/modules/agreements/infra/repositories/agreement-adjustment-prisma.repository";
import { civilToUtcDate, toCivilString, utcDateToCivil } from "@/lib/civil-date";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { AGREEMENT_FIXTURE_USERS as USERS, AGREEMENT_FIXTURES as F } from "@/prisma/seed/presets/agreement-fixtures.preset";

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
    new AgreementAdjustmentPrismaRepository(tx).findAgreementContext(id, contextId, ["PAYABLE", "RECEIVABLE"]);

describe("contrato: leitura para ajuste", () => {
    it("traz regras e valores em ordem de vigência", async () => {
        const { id, contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            const contract = await read(tx, id, contextId);
            assert.ok(contract);
            assert.deepEqual(contract.rules.map((r) => utcDateToCivil(r.effectiveFrom)), F.scheduled.rules.map((r) => r.effectiveFrom));
            assert.deepEqual(contract.amountEntries.map((e) => toCivilString(e.effectiveAt)), F.scheduled.amounts.map((a) => a.effectiveAt));
        });
    });

    it("devolve o arquivado marcado e esconde o de outro contexto", async () => {
        const archived = await fixture(F.archived.name);
        const foreign = await fixture(F.otherContext.name, USERS.other.email);
        await rolledBack(async (tx) => {
            assert.ok((await read(tx, archived.id, archived.contextId))?.removedAt);
            assert.equal(await read(tx, foreign.id, archived.contextId), null);
        });
    });
});

describe("contrato: gravações", () => {
    it("uma regra por dia de vigência: a segunda no mesmo dia atualiza", async () => {
        const { id, contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            const repo = new AgreementAdjustmentPrismaRepository(tx);
            const rule = { agreementId: id, effectiveFrom: civilToUtcDate("2027-05-01"), dueMonth: null, closingDay: null, closingMonth: null };
            const first = await repo.upsertCycleRule({ ...rule, dueDay: 7 });
            const second = await repo.upsertCycleRule({ ...rule, dueDay: 9 });
            assert.equal(second.id, first.id);
            const contract = await read(tx, id, contextId);
            assert.equal(contract?.rules.length, F.scheduled.rules.length + 1);
            assert.equal(contract?.rules.find((r) => r.id === first.id)?.dueDay, 9);
        });
    });

    it("o valor é um livro de deltas: cada ajuste acrescenta uma linha", async () => {
        const { id, contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            await new AgreementAdjustmentPrismaRepository(tx).addAmountEntry({ agreementId: id, delta: -500, effectiveAt: new Date(), reason: "Teste" });
            const contract = await read(tx, id, contextId);
            assert.equal(contract?.amountEntries.length, F.scheduled.amounts.length + 1);
        });
    });

    it("o cartão nasce com contrato mensal, uma regra e o limite como primeiro valor", async () => {
        const { contextId } = await fixture(F.scheduled.name);
        await rolledBack(async (tx) => {
            const { id } = await new CardPrismaRepository(tx).create({
                contextId, name: "Contrato de cartão do spec", limit: 90000, closingDay: 3, dueDay: 12, startsOn: "2026-02-04",
            });
            const contract = await tx.agreement.findUniqueOrThrow({
                where: { balanceId: id },
                include: { rules: true, amountEntries: true },
            });
            assert.equal(contract.frequency, "MONTHLY");
            assert.equal(contract.interval, 1);
            assert.equal(contract.isActive, true);
            assert.equal(contract.endsAt, null);
            assert.equal(utcDateToCivil(contract.startsAt), "2026-02-04");
            assert.deepEqual(
                contract.rules.map((r) => [utcDateToCivil(r.effectiveFrom), r.closingDay, r.dueDay, r.dueMonth]),
                [["2026-02-04", 3, 12, null]],
            );
            assert.deepEqual(contract.amountEntries.map((e) => [e.amount, e.reason]), [[90000, "Limite inicial"]]);
        });
    });
});
