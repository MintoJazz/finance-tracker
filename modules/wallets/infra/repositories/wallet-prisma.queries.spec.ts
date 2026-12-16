/** Integração contra o banco semeado com `wallet-fixtures` (DIR-TEST-003). */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { toCivilString } from "@/lib/civil-date";
import { prisma } from "@/lib/server/prisma";
import { WalletSummarySchema } from "@/modules/wallets/models/wallet.schema";
import {
    WALLET_FIXTURE_USERS as USERS,
    WALLET_FIXTURES as F,
} from "@/prisma/seed/presets/wallet-fixtures.preset";
import { WalletPrismaQueries } from "./wallet-prisma.queries";

const activeNames = [F.withBalance, F.negative, F.idle, F.reversed, F.counterpart].map((f) => f.name);
const day = (value: Date | string | null | undefined) =>
    value instanceof Date ? toCivilString(value) : value;

describe("WalletPrismaQueries", () => {
    const queries = new WalletPrismaQueries();
    let contextId: number;
    let otherContextId: number;
    const ids = new Map<string, number>();
    const id = (name: string) => {
        const found = ids.get(name);
        assert.ok(found, `fixture "${name}" não existe: rode npm run db:seed:reset`);
        return found;
    };
    const contextOf = async (email: string) => {
        const member = await prisma.contextMember.findFirst({ where: { party: { auth: { email } } } });
        assert.ok(member, `usuário de fixture ${email} não existe: rode npm run db:seed:reset`);
        return member.contextId;
    };

    before(async () => {
        contextId = await contextOf(USERS.owner.email);
        otherContextId = await contextOf(USERS.other.email);
        const rows = await prisma.balance.findMany({
            where: { contextId: { in: [contextId, otherContextId] } },
        });
        for (const row of rows) ids.set(row.name, row.id);
    });
    after(() => prisma.$disconnect());

    it("lista só carteiras ativas do contexto, por nome", async () => {
        const page = await queries.listWalletsByContextId(contextId, { page: 1, pageSize: 10 });
        assert.deepEqual(page.data.map((w) => w.name), activeNames);
        assert.equal(page.total, activeNames.length);
    });

    it("pagina no banco", async () => {
        const page = await queries.listWalletsByContextId(contextId, { page: 2, pageSize: 2 });
        assert.deepEqual(page.data.map((w) => w.name), activeNames.slice(2, 4));
        assert.deepEqual([page.pageIndex, page.pageSize, page.pageCount], [1, 2, 3]);
    });

    it("busca por nome sem diferenciar maiúsculas", async () => {
        const page = await queries.listWalletsByContextId(contextId, { page: 1, pageSize: 10 }, { search: "NEGATIVA" });
        assert.deepEqual(page.data.map((w) => w.name), [F.negative.name]);
    });

    it("archivedOnly traz só as arquivadas", async () => {
        const page = await queries.listWalletsByContextId(contextId, { page: 1, pageSize: 10 }, { archivedOnly: true });
        assert.deepEqual(page.data.map((w) => [w.name, w.isArchived]), [[F.archived.name, true]]);
    });

    it("saldo com sinal e data da última atividade", async () => {
        for (const fixture of [F.withBalance, F.negative]) {
            const wallet = await queries.findWalletById(id(fixture.name), contextId);
            assert.equal(wallet?.amount, fixture.amount);
            assert.equal(day(wallet?.lastActivityAt), fixture.day);
        }
    });

    it("sem lançamentos e só com lançamento estornado: saldo 0 e sem atividade", async () => {
        for (const fixture of [F.idle, F.reversed, F.counterpart]) {
            const wallet = await queries.findWalletById(id(fixture.name), contextId);
            assert.equal(wallet?.amount, 0, fixture.name);
            assert.equal(wallet?.lastActivityAt, null, fixture.name);
        }
    });

    it("lista, seletor e busca por ID devolvem o mesmo item (DIR-ARQ-015)", async () => {
        const byId = await queries.findWalletById(id(F.withBalance.name), contextId);
        const active = await queries.listActiveWallets(contextId);
        const page = await queries.listWalletsByContextId(contextId, { page: 1, pageSize: 10 });

        assert.ok(WalletSummarySchema.safeParse(byId).success);
        assert.deepEqual(active[0], byId);
        assert.deepEqual(page.data, active);
    });

    it("busca por ID inclui arquivada, marcada como tal (DIR-ARQ-010)", async () => {
        const summary = await queries.findWalletById(id(F.archived.name), contextId);
        const details = await queries.findWalletDetailsById(id(F.archived.name), contextId);
        assert.equal(summary?.isArchived, true);
        assert.equal(details?.isArchived, true);
        assert.equal(details?.amount, F.archived.amount);
        assert.ok(details?.createdAt instanceof Date);
    });

    it("não devolve carteira de outro contexto", async () => {
        const foreign = id(F.otherContext.name);
        assert.equal(await queries.findWalletById(foreign, contextId), null);
        assert.equal(await queries.findWalletDetailsById(foreign, contextId), null);
        assert.equal((await queries.findWalletById(foreign, otherContextId))?.amount, F.otherContext.amount);
    });

    it("reserva não é carteira (DIR-DOM-012)", async () => {
        assert.equal(await queries.findWalletById(id(F.reserve.name), contextId), null);
    });
});
