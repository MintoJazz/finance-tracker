import { afterAll, describe, expect, it } from "vitest";
import { buildLedgerEntry } from "@/domain/movements/core/build-ledger-entry";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { bindMovementRepository } from "../instances";
import { OverdueBalancePrismaQueries } from "./overdue-balance-prisma.queries";

class Rollback extends Error {}

const TODAY = "2026-12-30";

type Leg = { type: "ACCRUAL" | "SETTLEMENT"; due: string; competence?: string; amount?: number };

/** Grava os lançamentos numa conta nova, num espaço novo, e diz se ela está em atraso. Desfaz tudo. */
async function isOverdue(balanceType: "PAYABLE" | "RECEIVABLE", legs: Leg[], reversed: number[] = []): Promise<boolean> {
    let overdue: number[] = [];
    let accountId = 0;
    const work = async (tx: Prisma.TransactionClient) => {
        const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-overdue" } });
        const create = async (name: string, type: "WALLET" | "CATEGORY" | "PAYABLE" | "RECEIVABLE") =>
            (await tx.balance.create({ data: { contextId, name, balanceType: type }, select: { id: true } })).id;
        const wallet = await create("Carteira", "WALLET");
        const category = await create("Categoria", "CATEGORY");
        accountId = await create("Conta", balanceType);

        const repository = bindMovementRepository(tx);
        const entryIds: number[] = [];
        for (const { type, due, competence = due, amount = 1000 } of legs) {
            const other = type === "ACCRUAL" ? category : wallet;
            const grows = type === "ACCRUAL";
            // A pagar cresce saindo da conta; a receber, entrando nela.
            const [outOf, into] = grows === (balanceType === "PAYABLE") ? [accountId, other] : [other, accountId];
            const entry = buildLedgerEntry({ type, outOf, into, amount, description: "Teste", dueDate: due, competenceDate: competence });
            entryIds.push((await repository.createEntry(contextId, entry)).id);
        }
        for (const index of reversed) await repository.createReversal(contextId, entryIds[index]);

        overdue = await new OverdueBalancePrismaQueries(tx).findOverdueBalanceIds(contextId, TODAY);
        throw new Rollback();
    };
    await prisma.$transaction(work).catch((error) => {
        if (!(error instanceof Rollback)) throw error;
    });
    return overdue.includes(accountId);
}

const bill = (due: string, amount?: number): Leg => ({ type: "ACCRUAL", due, amount });
const paid = (due: string, competence: string, amount?: number): Leg => ({ type: "SETTLEMENT", due, competence, amount });

afterAll(() => prisma.$disconnect());

describe.each(["PAYABLE", "RECEIVABLE"] as const)("findOverdueBalanceIds: %s", (type) => {
    it.each<[string, Leg[], boolean]>([
        ["vencida sem baixa", [bill("2026-12-10")], true],
        ["vence hoje", [bill("2026-12-30")], false],
        ["ainda vai vencer", [bill("2027-01-10")], false],
        ["atrasada, baixada hoje", [bill("2026-12-10"), paid("2026-12-30", "2026-12-10")], false],
        ["baixada em parte", [bill("2026-12-10"), paid("2026-12-30", "2026-12-10", 400)], true],
        [
            "janeiro adiantado não esconde novembro",
            [bill("2026-11-10"), bill("2027-01-10"), paid("2026-12-20", "2027-01-10")],
            true,
        ],
        ["novembro baixado, dezembro em aberto", [bill("2026-11-10"), bill("2026-12-10"), paid("2026-12-30", "2026-11-10")], true],
        ["baixa em outro dia do mesmo ciclo", [bill("2026-11-10"), bill("2026-12-10"), paid("2026-11-12", "2026-11-12"), paid("2026-12-12", "2026-12-12")], false],
        ["baixa com competência antes da primeira conta", [bill("2026-12-10"), paid("2026-12-05", "2026-12-05")], false],
    ])("%s", async (_, legs, expected) => {
        expect(await isOverdue(type, legs)).toBe(expected);
    });

    it("a baixa estornada não conta", async () => {
        expect(await isOverdue(type, [bill("2026-12-10"), paid("2026-12-30", "2026-12-10")], [1])).toBe(true);
    });

    it("a conta estornada não conta", async () => {
        expect(await isOverdue(type, [bill("2026-12-10")], [0])).toBe(false);
    });
});
