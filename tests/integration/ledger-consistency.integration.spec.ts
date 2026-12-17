/**
 * As duas implementações de "lançamento que conta" no razão concordam (DIR-DB-025, DEC-019):
 * `sumByBalance` (domain/movements) e a agregação de ciclos (domain/cycles).
 *
 * Medida comparada: `remainingAmount` de cada ciclo. Para cartão (`CREDIT`, polaridade -1) com
 * lançamentos, ele é `max(0, -soma dos amount do ciclo)`; logo a soma dos ciclos é `-sumByBalance`.
 * `totalAmount` não serve: é a dívida bruta, sem os pagamentos.
 *
 * A igualdade vale se todo lançamento cai nos ciclos gerados e nenhum ciclo tem saldo credor
 * (o `max(0, …)` o esconderia). A fixture garante as duas coisas e o spec confere a segunda.
 *
 * Roda contra o banco semeado com `cycle-fixtures` (DIR-TEST-003).
 */
import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";
import { CycleWindowEngine } from "@/domain/cycles/core/cycle-window.engine";
import { cycleQueries } from "@/domain/cycles/infra/instances";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { prisma } from "@/lib/server/prisma";
import { CYCLE_FIXTURE_USERS as USERS, CYCLE_FIXTURES as F } from "@/prisma/seed/presets/cycle-fixtures.preset";

describe("razão: agregação de ciclos e soma por conta", () => {
    afterAll(() => prisma.$disconnect());

    it("a soma do em aberto dos ciclos é a dívida da conta", async () => {
        const member = await prisma.contextMember.findFirst({
            where: { party: { auth: { email: USERS.owner.email } } },
        });
        const card =
            member &&
            (await prisma.balance.findFirst({ where: { name: F.ledgerCard.name, contextId: member.contextId } }));
        assert.ok(card, "fixture do cartão do razão não existe: rode npm run db:seed:reset");
        const { id: balanceId, contextId } = card;

        const reversals = await prisma.entry.count({
            where: { reversesEntryId: { not: null }, movements: { some: { balanceId } } },
        });
        assert.equal(reversals, 1, "a fixture precisa de um par estornado e estorno");

        const agreement = await cycleQueries.findAgreementContext(balanceId, contextId);
        assert.ok(agreement);
        const window = { from: new Date(2026, 0, 1), to: new Date(2026, 11, 31) };
        const rules = await cycleQueries.findCycleRulesInWindow({ agreementId: balanceId, contextId, ...window });
        const cycles = await cycleQueries.aggregateCycles({
            balanceId,
            contextId,
            balanceType: agreement.balanceType,
            windows: CycleWindowEngine.generateWindows({ agreement, rules, window, anchorMode: "OVERLAP" }),
            today: new Date(2026, 4, 15),
            isOnce: false,
            includeProjected: true,
        });

        for (const cycle of cycles) {
            assert.equal(
                cycle.remainingAmount,
                cycle.recognizedAmount - cycle.paidAmount - cycle.transferredAmount,
                `ciclo ${cycle.label} com saldo credor: a comparação deixa de valer`
            );
        }

        const fromCycles = cycles.reduce((sum, cycle) => sum + cycle.remainingAmount, 0);
        const fromLedger = (await balanceAmountQueries.sumByBalance([balanceId])).get(balanceId);
        const [first, second] = F.ledgerCard.purchases;
        assert.equal(fromLedger, -(first.amount + second.amount - F.ledgerCard.payment.amount));
        assert.equal(fromCycles, -fromLedger);
    });
});
