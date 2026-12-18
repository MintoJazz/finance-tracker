import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { resolveLinkPeriods } from "./link-periods";
import type { MovementStatementRow } from "./movement-statement-prisma.fetcher";

const PAID_AT = new Date("2026-12-10T00:00:00.000Z");
const COMPETENCE = new Date("2026-11-20T00:00:00.000Z");

const row = (balanceType: string, competanceDate: Date | null) =>
    ({
        balanceId: 1,
        entry: { dueDate: PAID_AT, competanceDate, movements: [{ balanceId: 7, balance: { balanceType } }] },
    }) as unknown as MovementStatementRow;

function makeFetcher() {
    const asked: number[][] = [];
    const dates: Date[] = [];
    return {
        asked,
        dates,
        lookup: async (ids: number[]) => {
            asked.push(ids);
            return ({ date }: { balanceId: number; date: Date }) => {
                dates.push(date);
                return null;
            };
        },
    };
}

describe("resolveLinkPeriods", () => {
    it("procura a fatura pela competência, não pela data do pagamento (DIR-DB-041)", async () => {
        const fetcher = makeFetcher();
        const rows = [row("CREDIT", COMPETENCE), row("CREDIT", null)];

        const resolve = await resolveLinkPeriods(rows, fetcher);
        rows.forEach((r) => resolve(7, r.entry));

        assert.equal(fetcher.asked.length, 1, "uma consulta por página");
        assert.deepEqual(fetcher.dates, [COMPETENCE, PAID_AT]);
    });

    it("só pergunta por cartões", async () => {
        const fetcher = makeFetcher();
        await resolveLinkPeriods([row("CATEGORY", null), row("PAYABLE", null)], fetcher);
        assert.deepEqual(fetcher.asked, [[]]);
    });
});
