import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildNewAgreement } from "@/domain/agreements/core/new-agreement";
import { bindAgreementQueries } from "@/domain/agreements/infra/instances";
import { bindCycleQueries } from "@/domain/cycles/infra/instances";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { spaceQueries } from "@/domain/space/infra/instances";
import { makeLoadPlannerCycles } from "@/features/agreements-planner/use-cases/load-planner-cycles";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { LEDGER_INVARIANTS } from "@/prisma/invariants/ledger-invariants";
import { CARD_FIXTURE_USERS as USERS } from "@/prisma/seed/presets/card-fixtures.preset";

/** As saídas do ciclo vencido sem registro, de ponta a ponta, num espaço novo. Cada caso SEMPRE sofre rollback. */

const holder = vi.hoisted(() => ({ tx: null as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/prisma", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/lib/server/prisma")>();
    const proxied = new Proxy(actual.prisma, {
        get(target, prop) {
            if (prop === "$transaction" && holder.tx) return (work: (tx: unknown) => unknown) => work(holder.tx);
            // O acesso também é lido pela transação do teste, onde o espaço existe.
            const source = holder.tx ? (holder.tx as typeof target) : target;
            const value = Reflect.get(source, prop);
            return typeof value === "function" ? value.bind(source) : value;
        },
    });
    return { ...actual, prisma: proxied };
});

class Rollback extends Error {}
const TODAY = "2026-12-30";

let waiving: typeof import("@/features/waive-cycle/factory");
let billing: typeof import("@/features/record-cycle-bill/factory");
let paying: typeof import("@/features/pay-cycle/factory");
let partyId: number;
beforeAll(async () => {
    waiving = await import("@/features/waive-cycle/factory");
    billing = await import("@/features/record-cycle-bill/factory");
    paying = await import("@/features/pay-cycle/factory");
    partyId = (await prisma.contextMember.findFirstOrThrow({ where: { party: { auth: { email: USERS.owner.email } } } })).partyId;
});
beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${TODAY}T15:00:00`) }));
afterEach(() => void vi.useRealTimers());
afterAll(() => prisma.$disconnect());

/** Uma recorrência mensal que venceu em 10/12, com ou sem categoria. */
async function setup(tx: Prisma.TransactionClient) {
    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-unrecorded" } });
    await tx.contextMember.create({ data: { contextId, partyId, role: "OWNER", status: "ACTIVE", joinedAt: new Date() } });
    const category = async (name: string, parentId?: number) =>
        (await tx.balance.create({ data: { name, balanceType: "CATEGORY", parentId, contextId }, select: { id: true } })).id;
    const home = await category("Contas da casa", await category("Casa"));

    const recurrence = async (balanceType: "PAYABLE" | "RECEIVABLE", parentId: number | null) =>
        (
            await tx.balance.create({
                data: {
                    contextId, name: "Luz", balanceType, parentId,
                    agreement: {
                        // Cadastrada antes do vencimento: só assim o ciclo é pendência.
                        create: { createdAt: new Date("2026-01-01T12:00:00"), ...buildNewAgreement({
                            startsOn: "2026-01-01", frequency: "MONTHLY", deadlines: { closingDay: null, dueDay: 10 },
                            initialAmount: { amount: 2190, effectiveAt: new Date("2026-01-01T12:00:00"), reason: "Inicial" },
                        }) },
                    },
                },
                select: { id: true },
            })
        ).id;
    const luz = await recurrence("PAYABLE", home);
    const aluguel = await recurrence("RECEIVABLE", home);
    const semCategoria = await recurrence("PAYABLE", null);

    const session = { contextId, partyId };
    const december = (id: number): CycleRef => ({ type: "RECURRENCE", id, from: "2026-12-01" });
    const load = makeLoadPlannerCycles({
        ...bindAgreementQueries(tx),
        findSpaceIdentities: spaceQueries.findSpaceIdentities,
        aggregateCycles: bindCycleQueries(tx).aggregateCycles,
        listInstallmentParcels: async () => [],
    });
    /** Situação e restante de dezembro, como o planner mostra. */
    const shown = async (id: number) => {
        const cycles = await load(contextId, { period: { from: "2026-12-01", to: "2026-12-31" } }, new Date());
        const cycle = cycles.find(({ agreement }) => agreement.target.id === id);
        return [cycle?.status, cycle?.remaining];
    };
    /** Lançamentos que valem da conta. */
    const ledger = async (balanceId: number) =>
        (
            await tx.entry.findMany({
                where: { movements: { some: { balanceId } }, reversesEntryId: null, reversedBy: { is: null } },
                include: { movements: { orderBy: { id: "asc" } } },
                orderBy: { id: "asc" },
            })
        ).map((e) => [e.type, e.dueDate.toISOString().slice(0, 10), e.competanceDate?.toISOString().slice(0, 10), ...e.movements.map((m) => [m.balanceId, m.amount])]);
    /** O que `npm run check:db` acusaria com o que foi gravado aqui. */
    const broken = async () => {
        const ids: string[] = [];
        for (const { id, sql } of LEDGER_INVARIANTS) {
            if ((await tx.$queryRawUnsafe<unknown[]>(sql)).length > 0) ids.push(id);
        }
        return ids;
    };
    return { tx, session, home, luz, aluguel, semCategoria, december, shown, ledger, broken };
}
type World = Awaited<ReturnType<typeof setup>>;

const inWorld = (work: (world: World) => Promise<void>) => async () => {
    try {
        await prisma.$transaction(
            async (tx) => {
                holder.tx = tx;
                await work(await setup(tx));
                throw new Rollback();
            },
            { timeout: 60_000 },
        );
    } catch (error) {
        if (!(error instanceof Rollback)) throw error;
    } finally {
        holder.tx = null;
    }
};

describe("não houve cobrança", () => {
    it("dispensa só o ciclo, sem categoria nem valor; desfazer o devolve a confirmar, e dá para dispensar de novo", inWorld(async ({ tx, session, semCategoria, december, shown, ledger, broken }) => {
        const before = await broken();
        const ref = december(semCategoria);
        expect(await shown(semCategoria)).toEqual(["UNRECORDED", 0]);

        expect(await waiving.waiveCycle(session, ref)).toMatchObject({ success: true });
        expect(await shown(semCategoria)).toEqual(["WAIVED", 0]);
        expect(await ledger(semCategoria)).toEqual([["ADJUSTMENT", TODAY, "2026-12-01", [semCategoria, 0]]]);
        // A dispensa não prende a falta de categoria, e o razão continua íntegro.
        expect(await bindMovementRepository(tx).hasLiveEntries(semCategoria, session.contextId)).toBe(false);
        expect(await broken()).toEqual(before);

        expect(await waiving.waiveCycle(session, ref)).toMatchObject({ success: false, error: expect.stringMatching(/já tem registro/) });
        expect(await billing.getCycleBill(session, ref)).toMatchObject({ success: false });

        expect(await waiving.undoCycleWaiver(session, ref)).toMatchObject({ success: true });
        expect(await shown(semCategoria)).toEqual(["UNRECORDED", 0]);
        expect(await broken()).toEqual(before);
        expect(await waiving.undoCycleWaiver(session, ref)).toMatchObject({ success: false, error: expect.stringMatching(/não está dispensado/) });
        expect(await waiving.waiveCycle(session, ref)).toMatchObject({ success: true });
    }));

    it("os outros ciclos da recorrência não mudam", inWorld(async ({ tx, session, luz, december }) => {
        await waiving.waiveCycle(session, december(luz));
        const november = await paying.bindLoadCycleToPay(tx)(session.contextId, { ...december(luz), from: "2026-11-01" }, new Date());
        expect(november.cycle.hasEntries).toBe(false);
    }));
});

describe("ainda vou pagar", () => {
    it("a conta entra com o valor informado, e o ciclo fica atrasado", inWorld(async ({ session, luz, home, december, shown, ledger, broken }) => {
        const before = await broken();
        expect(await billing.getCycleBill(session, december(luz))).toMatchObject({ data: { expected: 2190, needsCategory: false } });
        expect(await billing.recordCycleBill(session, { cycle: december(luz), amount: 3000, hasCategory: false })).toMatchObject({ success: true });
        expect(await ledger(luz)).toEqual([["ACCRUAL", "2026-12-10", "2026-12-10", [luz, -3000], [home, 3000]]]);
        expect(await shown(luz)).toEqual(["OVERDUE", 3000]);
        expect(await broken()).toEqual(before);
        expect(await waiving.waiveCycle(session, december(luz))).toMatchObject({ success: false });
    }));

    it("a receber: a receita entra, e o ciclo fica em atraso", inWorld(async ({ session, aluguel, home, december, shown, ledger }) => {
        expect(await billing.recordCycleBill(session, { cycle: december(aluguel), amount: 2190, hasCategory: false })).toMatchObject({ success: true });
        expect(await ledger(aluguel)).toEqual([["ACCRUAL", "2026-12-10", "2026-12-10", [home, -2190], [aluguel, 2190]]]);
        expect(await shown(aluguel)).toEqual(["OVERDUE", 2190]);
    }));

    it("sem categoria: a escolhida fica na recorrência", inWorld(async ({ tx, session, semCategoria, home, december, shown }) => {
        const cycle = december(semCategoria);
        expect(await billing.getCycleBill(session, cycle)).toMatchObject({ data: { needsCategory: true } });
        expect(await billing.recordCycleBill(session, { cycle, amount: 2190, hasCategory: false })).toMatchObject({ success: false, error: expect.stringMatching(/categoria/) });
        expect(await billing.recordCycleBill(session, { cycle, amount: 2190, hasCategory: true, subcategoryId: home })).toMatchObject({ success: true });
        expect(await shown(semCategoria)).toEqual(["OVERDUE", 2190]);
        expect((await tx.balance.findUniqueOrThrow({ where: { id: semCategoria } })).parentId).toBe(home);
    }));
});
