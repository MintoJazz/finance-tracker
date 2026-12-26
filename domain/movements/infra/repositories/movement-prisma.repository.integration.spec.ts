import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { CARD_FIXTURE_USERS as USERS, CARD_FIXTURES as F } from "@/prisma/seed/presets/card-fixtures.preset";
import { buildDirectEntry } from "../../core/build-direct-entry";
import { MovementDomainError } from "../../core/movement-errors";
import { bindMovementRepository } from "../instances";

class Rollback extends Error {}

async function rolledBack(work: (tx: Prisma.TransactionClient) => Promise<void>) {
    try {
        await prisma.$transaction(async (tx) => {
            await work(tx);
            throw new Rollback();
        });
    } catch (error) {
        if (!(error instanceof Rollback)) throw error;
    }
}

let contextId: number;
let ids: { wallet: number; leaf: number };

beforeAll(async () => {
    const member = await prisma.contextMember.findFirstOrThrow({ where: { party: { auth: { email: USERS.owner.email } } } });
    contextId = member.contextId;
    const byName = async (name: string) => (await prisma.balance.findFirstOrThrow({ where: { contextId, name } })).id;
    ids = { wallet: await byName(F.wallet), leaf: await byName(F.category.leaf) };
});
afterAll(() => prisma.$disconnect());

const entry = () => buildDirectEntry({ nature: "PAY", accountId: ids.wallet, counterpartId: ids.leaf, amount: 1000, description: "Teste", dueDate: "2026-03-05" });

describe("MovementPrismaRepository.createEntry", () => {
    it("grava a entrada com os dois movimentos", async () => {
        await rolledBack(async (tx) => {
            const { id } = await bindMovementRepository(tx).createEntry(contextId, entry());
            const saved = await tx.entry.findUniqueOrThrow({ where: { id }, include: { movements: true } });
            expect(saved.type).toBe("DIRECT");
            expect(saved.dueDate.toISOString()).toBe("2026-03-05T12:00:00.000Z");
            expect(saved.movements.reduce((sum, m) => sum + m.amount, 0)).toBe(0);
        });
    });

    it("recusa saldo de outro contexto", async () => {
        await rolledBack(async (tx) => {
            await expect(bindMovementRepository(tx).createEntry(contextId + 9999, entry())).rejects.toBeInstanceOf(MovementDomainError);
        });
    });

    it("recusa saldo arquivado", async () => {
        await rolledBack(async (tx) => {
            await tx.balance.update({ where: { id: ids.leaf }, data: { removedAt: new Date() } });
            const before = await tx.entry.count();
            await expect(bindMovementRepository(tx).createEntry(contextId, entry())).rejects.toBeInstanceOf(MovementDomainError);
            expect(await tx.entry.count()).toBe(before);
        });
    });
});
