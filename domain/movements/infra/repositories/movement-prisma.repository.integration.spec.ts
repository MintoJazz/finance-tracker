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

describe("MovementPrismaRepository.lockBalance", () => {
    it("a segunda transação espera a primeira terminar", async () => {
        const events: string[] = [];
        const locked = Promise.withResolvers<void>();
        const release = Promise.withResolvers<void>();

        const first = rolledBack(async (tx) => {
            await bindMovementRepository(tx).lockBalance(contextId, ids.wallet);
            events.push("primeira reservou");
            locked.resolve();
            await release.promise;
            events.push("primeira terminou");
        });
        await locked.promise;
        const second = rolledBack(async (tx) => {
            await bindMovementRepository(tx).lockBalance(contextId, ids.wallet);
            events.push("segunda reservou");
        });

        // O banco mostra a segunda parada na trava antes de a primeira ser liberada.
        await expect
            .poll(async () => {
                const [row] = await prisma.$queryRaw<{ waiting: number }[]>`
                    SELECT COUNT(*)::int AS waiting FROM pg_stat_activity
                    WHERE wait_event_type = 'Lock' AND query LIKE '%FOR UPDATE%' AND datname = current_database()
                `;
                return row.waiting;
            }, { timeout: 4000 })
            .toBeGreaterThan(0);
        release.resolve();
        await Promise.all([first, second]);
        expect(events).toEqual(["primeira reservou", "primeira terminou", "segunda reservou"]);
    });

    it("recusa conta de outro contexto", async () => {
        await rolledBack(async (tx) => {
            await expect(bindMovementRepository(tx).lockBalance(contextId + 9999, ids.wallet)).rejects.toBeInstanceOf(MovementDomainError);
        });
    });
});

describe("MovementPrismaRepository: estorno", () => {
    it("inverte os valores, mantém as datas e aponta para o original, que não muda", async () => {
        await rolledBack(async (tx) => {
            const repository = bindMovementRepository(tx);
            const { id } = await repository.createEntry(contextId, entry());
            const original = await tx.entry.findUniqueOrThrow({ where: { id }, include: { movements: true } });

            const reversal = await repository.createReversal(contextId, id);
            const saved = await tx.entry.findUniqueOrThrow({ where: { id: reversal.id }, include: { movements: { orderBy: { id: "asc" } } } });
            expect(saved).toMatchObject({
                type: "REVERSAL",
                reversesEntryId: id,
                description: "Estorno: Teste",
                dueDate: original.dueDate,
                competanceDate: original.competanceDate,
            });
            expect(saved.movements).toMatchObject([
                { balanceId: ids.wallet, amount: 1000, direction: "CREDIT" },
                { balanceId: ids.leaf, amount: -1000, direction: "DEBIT" },
            ]);
            expect(await tx.entry.findUniqueOrThrow({ where: { id }, include: { movements: true } })).toEqual(original);
        });
    });

    it("não estorna duas vezes, nem estorna um estorno, nem de outro contexto", async () => {
        await rolledBack(async (tx) => {
            const repository = bindMovementRepository(tx);
            const { id } = await repository.createEntry(contextId, entry());
            await expect(repository.createReversal(contextId + 9999, id)).rejects.toBeInstanceOf(MovementDomainError);
            const reversal = await repository.createReversal(contextId, id);
            await expect(repository.createReversal(contextId, id)).rejects.toBeInstanceOf(MovementDomainError);
            await expect(repository.createReversal(contextId, reversal.id)).rejects.toBeInstanceOf(MovementDomainError);
        });
    });
});

describe("MovementPrismaRepository.listLiveEntries", () => {
    it("traz os do período, pelos dias das pontas, sem os estornados nem os estornos", async () => {
        await rolledBack(async (tx) => {
            const repository = bindMovementRepository(tx);
            const account = (await tx.balance.create({ data: { contextId, name: "Conta do teste", balanceType: "WALLET" } })).id;
            const add = async (competenceDate: string) =>
                (await repository.createEntry(contextId, { ...buildDirectEntry({ nature: "PAY", accountId: account, counterpartId: ids.leaf, amount: 500, description: "Teste", dueDate: "2026-12-30" }), competenceDate })).id;
            const before = await add("2026-11-30");
            const first = await add("2026-12-01");
            const last = await add("2026-12-31");
            const reversed = await add("2026-12-15");
            const after = await add("2027-01-01");
            await repository.createReversal(contextId, reversed);

            const december = await repository.listLiveEntries(account, contextId, { from: "2026-12-01", to: "2026-12-31" });
            expect(december.map((e) => e.id)).toEqual([first, last]);
            expect(december[0]).toEqual({
                id: first,
                type: "DIRECT",
                competenceDate: "2026-12-01",
                movements: [{ balanceId: account, amount: -500 }, { balanceId: ids.leaf, amount: 500 }],
            });
            expect((await repository.listLiveEntries(account, contextId, null)).map((e) => e.id)).toEqual([before, first, last, after]);
            expect(await repository.listLiveEntries(account, contextId + 9999, null)).toEqual([]);
        });
    });
});
