import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { AGREEMENT_FIXTURE_USERS as USERS, AGREEMENT_FIXTURES as F } from "@/prisma/seed/presets/agreement-fixtures.preset";
import { utcDateToCivil } from "@/lib/civil-date";
import { CardPrismaRepository } from "./card-prisma.repository";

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

describe("CardPrismaRepository", () => {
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
