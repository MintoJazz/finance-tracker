/** Integração contra o banco semeado com `wallet-fixtures` (DIR-TEST-003). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import { WalletSummarySchema } from "@/domain/wallets/models/wallet.schema";
import {
    WALLET_FIXTURE_USERS as USERS,
    WALLET_FIXTURES as F,
} from "@/prisma/seed/presets/wallet-fixtures.preset";
import { makeWalletQueries } from "../instances";

// A soma real é de `movements` (DIR-ARQ-024) e tem spec lá; aqui um valor por conta prova a injeção.
const fakeAmount = (balanceId: number) => -balanceId;
const queries = makeWalletQueries(async (ids) => new Map(ids.map((id) => [id, fakeAmount(id)])));

const activeNames = [F.withBalance, F.negative, F.idle, F.reversed, F.counterpart].map((f) => f.name);

describe("WalletPrismaQueries", () => {
    let contextId: number;
    let otherContextId: number;
    const ids = new Map<string, number>();
    const id = (name: string) => {
        const found = ids.get(name);
        if (!found) throw new Error(`fixture "${name}" não existe: rode npm run db:seed:reset`);
        return found;
    };
    const contextOf = async (email: string) => {
        const member = await prisma.contextMember.findFirst({ where: { party: { auth: { email } } } });
        if (!member) throw new Error(`usuário de fixture ${email} não existe: rode npm run db:seed:reset`);
        return member.contextId;
    };

    beforeAll(async () => {
        contextId = await contextOf(USERS.owner.email);
        otherContextId = await contextOf(USERS.other.email);
        const rows = await prisma.balance.findMany({
            where: { contextId: { in: [contextId, otherContextId] } },
        });
        for (const row of rows) ids.set(row.name, row.id);
    });
    afterAll(() => prisma.$disconnect());

    it("lista só carteiras ativas do contexto, por nome", async () => {
        const page = await queries.listWalletsByContextId(contextId, { page: 1, pageSize: 10 });
        expect(page.data.map((w) => w.name)).toEqual(activeNames);
        expect(page.total).toBe(activeNames.length);
    });

    it("pagina no banco", async () => {
        const page = await queries.listWalletsByContextId(contextId, { page: 2, pageSize: 2 });
        expect(page.data.map((w) => w.name)).toEqual(activeNames.slice(2, 4));
        expect([page.pageIndex, page.pageSize, page.pageCount]).toEqual([1, 2, 3]);
    });

    it("busca por nome sem diferenciar maiúsculas", async () => {
        const page = await queries.listWalletsByContextId(contextId, { page: 1, pageSize: 10 }, { search: "NEGATIVA" });
        expect(page.data.map((w) => w.name)).toEqual([F.negative.name]);
        expect([page.total, page.unfilteredTotal]).toEqual([1, activeNames.length]);
    });

    it("archivedOnly traz só as arquivadas", async () => {
        const page = await queries.listWalletsByContextId(contextId, { page: 1, pageSize: 10 }, { archivedOnly: true });
        expect(page.data.map((w) => [w.name, w.isArchived])).toEqual([[F.archived.name, true]]);
        expect(page.unfilteredTotal).toBe(1);
    });

    it("saldo vem da soma injetada e a última atividade, do lançamento", async () => {
        for (const fixture of [F.withBalance, F.negative]) {
            const wallet = await queries.findWalletById(id(fixture.name), contextId);
            expect(wallet?.amount).toBe(fakeAmount(id(fixture.name)));
            expect(wallet?.lastActivityAt).toBe(fixture.day);
        }
    });

    it("sem lançamentos e só com lançamento estornado: sem atividade", async () => {
        for (const fixture of [F.idle, F.reversed, F.counterpart]) {
            const wallet = await queries.findWalletById(id(fixture.name), contextId);
            expect(wallet?.lastActivityAt, fixture.name).toBeNull();
        }
    });

    it("lista, seletor e busca por ID devolvem o mesmo item (DIR-ARQ-015)", async () => {
        const byId = await queries.findWalletById(id(F.withBalance.name), contextId);
        const active = await queries.listActiveWallets(contextId);
        const page = await queries.listWalletsByContextId(contextId, { page: 1, pageSize: 10 });

        expect(WalletSummarySchema.safeParse(byId).success).toBe(true);
        expect(active[0]).toEqual(byId);
        expect(page.data).toEqual(active);
    });

    it("busca por ID inclui arquivada, marcada como tal (DIR-ARQ-010)", async () => {
        const summary = await queries.findWalletById(id(F.archived.name), contextId);
        const details = await queries.findWalletDetailsById(id(F.archived.name), contextId);
        expect(summary?.isArchived).toBe(true);
        expect(details?.isArchived).toBe(true);
        expect(details?.amount).toBe(fakeAmount(id(F.archived.name)));
        expect(details?.createdAt).toBeInstanceOf(Date);
    });

    it("não devolve carteira de outro contexto", async () => {
        const foreign = id(F.otherContext.name);
        expect(await queries.findWalletById(foreign, contextId)).toBe(null);
        expect(await queries.findWalletDetailsById(foreign, contextId)).toBe(null);
        expect((await queries.findWalletById(foreign, otherContextId))?.id).toBe(foreign);
    });

    it("reserva não é carteira (DIR-DOM-012)", async () => {
        expect(await queries.findWalletById(id(F.reserve.name), contextId)).toBe(null);
    });
});
