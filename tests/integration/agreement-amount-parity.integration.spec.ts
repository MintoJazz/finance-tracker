/** O valor vigente existe no SQL da agregação de ciclos (DEC-019) e na calculadora: os dois concordam. */
import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";
import { cycleAggregationFetcher } from "@/domain/cycles/infra/instances";
import { sumEffectiveAmount } from "@/domain/agreements/core/agreement-ledger";
import { civilToLocalMidnight, toCivilString } from "@/lib/civil-date";
import { prisma } from "@/lib/server/prisma";
import { AGREEMENT_FIXTURE_USERS as USERS, AGREEMENT_FIXTURES as F } from "@/prisma/seed/presets/agreement-fixtures.preset";

afterAll(() => prisma.$disconnect());

describe("valor previsto do ciclo", () => {
    it("o SQL soma as mesmas linhas que sumEffectiveAmount na data do vencimento", async () => {
        const member = await prisma.contextMember.findFirstOrThrow({
            where: { party: { auth: { email: USERS.owner.email } } },
        });
        const balance = await prisma.balance.findFirstOrThrow({
            where: { name: F.scheduled.name, contextId: member.contextId },
            include: { agreement: { include: { amountEntries: true, rules: true } } },
        });
        assert.ok(balance.agreement);
        const { rules } = balance.agreement;
        const amountEntries = balance.agreement.amountEntries.map((entry) => ({ amount: entry.amount, effectiveAt: toCivilString(entry.effectiveAt) }));

        const window = (from: string, to: string) => ({
            range: { from, to },
            beginsAt: civilToLocalMidnight(from),
            endsAt: civilToLocalMidnight(to),
            closingDate: null,
            dueDate: civilToLocalMidnight(to),
            label: from,
            rule: rules[0],
            isBridgeCycle: false,
        });
        const windows = [
            window("2026-02-01", "2026-02-28"),
            window("2026-04-01", "2026-04-30"),
            window("2099-02-01", "2099-02-28"),
        ];

        const rows = await cycleAggregationFetcher.aggregate({
            balanceId: balance.id,
            contextId: balance.contextId,
            balanceType: "PAYABLE",
            windows,
            today: civilToLocalMidnight("2026-01-01"),
            isOnce: false,
            includeProjected: true,
        });

        assert.equal(rows.length, windows.length);
        for (const row of rows) {
            assert.equal(row.totalAmount, sumEffectiveAmount(amountEntries, row.dueDate), row.label);
        }
    });
});
