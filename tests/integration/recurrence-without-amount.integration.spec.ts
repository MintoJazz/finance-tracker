import { afterAll, describe, expect, it } from "vitest";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { bindRecurrenceRepository } from "@/domain/recurrences/infra/instances";
import { RecurrencePrismaQueries } from "@/domain/recurrences/infra/repositories/recurrence-prisma.queries";
import { makeAdjustRecurrenceAmount } from "@/features/adjust-recurrence-amount/use-cases/adjust-recurrence-amount.use-case";
import { getCreateRecurrenceDefaults } from "@/features/create-recurrence/components/form-defaults";
import { addCivilDays, toCivilString } from "@/lib/civil-date";
import { prisma } from "@/lib/server/prisma";

class Rollback extends Error {}

/** Da criação ao ajuste, com o banco: a transação sempre sofre rollback. */
describe("Recorrência sem valor definido", () => {
    afterAll(() => prisma.$disconnect());

    it("nasce sem linha de valor, ganha um por ajuste e volta a ficar sem", async () => {
        await prisma
            .$transaction(
                async (tx) => {
                    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-recurrence-no-amount" } });
                    const recurrences = bindRecurrenceRepository(tx);
                    const startDate = addCivilDays(toCivilString(new Date()), -40);
                    const { id } = await recurrences.create({ ...getCreateRecurrenceDefaults({ name: "Água", startDate }), amount: null, contextId, subcategoryId: null });
                    expect(await tx.agreementAmountEntry.count({ where: { agreementId: id } })).toBe(0);

                    const queries = new RecurrencePrismaQueries({ toSubcategoryOption, findOverdueBalanceIds: async () => [] }, tx);
                    const current = async () => (await queries.findRecurrenceById(id, contextId))?.currentAmount;
                    expect(await current()).toBeNull();

                    const ports = bindAgreementRepository(tx);
                    const adjust = makeAdjustRecurrenceAmount({
                        findSpaceAccess: async () => ({ canManageBalances: true }),
                        findByIdAndContextId: recurrences.findByIdAndContextId,
                        runInTransaction: (work) => work(ports),
                    });
                    const session = { contextId, partyId: 1 };
                    for (const [amount, expected] of [[9000, 9000], [0, null]] as const) {
                        expect((await adjust(session, { id, amount, effectiveMode: "NOW" })).success).toBe(true);
                        expect(await current()).toBe(expected);
                    }
                    throw new Rollback();
                },
                { timeout: 60_000 },
            )
            .catch((error) => {
                if (!(error instanceof Rollback)) throw error;
            });
    });
});
