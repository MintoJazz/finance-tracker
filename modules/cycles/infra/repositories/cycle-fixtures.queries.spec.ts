/** Integração contra o banco semeado com `cycle-fixtures` (DIR-TEST-003). */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { prisma } from "@/lib/server/prisma";
import { CycleWindowEngine } from "@/modules/cycles/application/services/cycle-window.engine";
import { CYCLE_FIXTURE_USERS as USERS, CYCLE_FIXTURES as F } from "@/prisma/seed/presets/cycle-fixtures.preset";
import { CyclePeriodPrismaFetcher } from "./cycle-period-prisma.fetcher";
import { CyclePrismaQueries } from "./cycle-prisma.queries";

const queries = new CyclePrismaQueries(prisma);
const today = new Date(2026, 4, 15);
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

/** Agrega os ciclos do 1º semestre de 2026 de uma conta das fixtures. */
async function semester(name: string) {
    const agreement = await queries.findAgreementContext(id(name), contextId);
    assert.ok(agreement);
    const window = { from: new Date(2026, 0, 1), to: new Date(2026, 5, 30) };
    const rules = await queries.findCycleRulesInWindow({ agreementId: id(name), contextId, ...window });
    return queries.aggregateCycles({
        balanceId: id(name),
        contextId,
        balanceType: agreement.balanceType,
        windows: CycleWindowEngine.generateWindows({ agreement, rules, window, anchorMode: "OVERLAP" }),
        today,
        isOnce: agreement.frequency === "ONCE",
        includeProjected: true,
    });
}
const month = <T extends { from: Date }>(rows: T[], iso: string) => {
    const row = rows.find((r) => r.from.toISOString().startsWith(iso));
    assert.ok(row, `ciclo ${iso} não encontrado`);
    return row;
};

describe("consultas de ciclo sobre as fixtures", () => {
    before(async () => {
        contextId = await contextOf(USERS.owner.email);
        otherContextId = await contextOf(USERS.other.email);
        const rows = await prisma.balance.findMany({ where: { contextId } });
        for (const row of rows) ids.set(row.name, row.id);
    });
    after(() => prisma.$disconnect());

    it("cabeçalho do contrato só no próprio contexto", async () => {
        const found = await queries.findAgreementContext(id(F.monthly.name), contextId);
        assert.equal(found?.balanceName, F.monthly.name);
        assert.equal(found?.balanceType, "PAYABLE");
        assert.equal(found?.frequency, "MONTHLY");
        assert.equal(await queries.findAgreementContext(id(F.monthly.name), otherContextId), null);
    });

    it("regras em ordem, com a âncora anterior e a posterior", async () => {
        const rules = await queries.findCycleRulesInWindow({
            agreementId: id(F.monthly.name),
            contextId,
            from: new Date(2026, 1, 1),
            to: new Date(2026, 1, 28),
        });
        assert.deepEqual(rules.map((r) => r.dueDay), [10, 20]);
    });

    it("mensal: fevereiro pago, março estornado não conta", async () => {
        const rows = await semester(F.monthly.name);
        assert.equal(month(rows, "2026-02").status, "PAID");
        const march = month(rows, "2026-03");
        assert.equal(march.movementsCount, 0);
        assert.equal(march.status, "UNRECORDED");
    });

    it("pontual com dívida no cartão: um ciclo, atrasado porque a fatura venceu em aberto", async () => {
        const rows = await semester(F.once.name);
        assert.equal(rows.length, 1);
        assert.equal(rows[0].transferredAmount, F.once.amount);
        assert.equal(rows[0].status, "OVERDUE");
    });

    it("fatura soma a compra e a dívida transferida", async () => {
        const march = month(await semester(F.card.name), "2026-02-21");
        assert.equal(march.totalAmount, F.card.expense + F.once.amount);
    });

    it("semanal e encerrado respeitam a frequência e o fim da vigência", async () => {
        assert.ok((await semester(F.weekly.name)).length >= 25);
        assert.equal((await semester(F.ended.name)).length, 3);
    });

    it("opções de ciclo saem como CycleOption da própria conta", async () => {
        const rules = await queries.findCycleRulesInWindow({
            agreementId: id(F.card.name), contextId, from: new Date(2026, 2, 1), to: new Date(2026, 2, 31),
        });
        const agreement = await queries.findAgreementContext(id(F.card.name), contextId);
        assert.ok(agreement);
        const window = { from: new Date(2026, 2, 1), to: new Date(2026, 2, 10) };
        const [option] = await queries.aggregateCycleOptions({
            balanceId: id(F.card.name), contextId, balanceType: "CREDIT", today, isOnce: false,
            windows: CycleWindowEngine.generateWindows({ agreement, rules, window, anchorMode: "OVERLAP" }),
            includeProjected: true,
        });
        assert.equal(option.balanceId, id(F.card.name));
        assert.equal(option.from, "2026-02-21");
        assert.equal(option.to, "2026-03-20");
    });

    it("período de uma data: ciclo que a contém, ou nulo para conta sem contrato", async () => {
        const lookup = await new CyclePeriodPrismaFetcher(prisma).lookup([id(F.card.name), id(F.wallet)]);
        const date = new Date("2026-03-05T00:00:00.000Z");
        assert.deepEqual(lookup({ balanceId: id(F.card.name), date }), { from: "2026-02-21", to: "2026-03-20" });
        assert.equal(lookup({ balanceId: id(F.wallet), date }), null);
    });
});
