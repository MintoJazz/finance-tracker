import assert from "node:assert/strict";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { CycleFrequency } from "@/prisma/generated/prisma/client";
import { RecurrencePrismaQueries } from "./recurrence-prisma.queries";

afterAll(() => prisma.$disconnect());

describe("RecurrencePrismaQueries.listAllRecurrences", () => {
    it("traz a desligada e a futura, sem a terminada, a arquivada, a pontual e a de outro espaço", async () => {
        const rollback = new Error("rollback");
        await assert.rejects(
            prisma.$transaction(async (tx) => {
                const own = await tx.financialContext.create({ data: { name: "Próprio" } });
                const foreign = await tx.financialContext.create({ data: { name: "Outro" } });
                const create = (
                    name: string,
                    agreement: { isActive?: boolean; startsAt?: Date; endsAt?: Date; frequency?: CycleFrequency } = {},
                    { contextId = own.id, removedAt }: { contextId?: number; removedAt?: Date } = {},
                ) =>
                    tx.balance.create({
                        data: {
                            contextId, name, removedAt, balanceType: "PAYABLE",
                            agreement: {
                                create: {
                                    startsAt: new Date("2020-01-01"),
                                    ...agreement,
                                    rules: { create: { dueDay: 10, effectiveFrom: new Date("2020-01-01") } },
                                },
                            },
                        },
                    });
                await create("Ativa");
                await create("Com fim adiante", { endsAt: new Date("2099-12-31") });
                await create("Desligada", { isActive: false });
                await create("Futura", { startsAt: new Date("2099-01-01") });
                await create("Terminada", { endsAt: new Date("2020-12-31") });
                await create("Pontual", { frequency: "ONCE" });
                await create("Arquivada", {}, { removedAt: new Date() });
                await create("De outro espaço", {}, { contextId: foreign.id });

                const queries = new RecurrencePrismaQueries(
                    { findOverdueBalanceIds: async () => [], toSubcategoryOption: () => assert.fail("sem categoria") },
                    tx,
                );
                const found = await queries.listAllRecurrences(own.id);

                expect(found.map(({ recurrence, isEnabled }) => [recurrence.name, isEnabled, recurrence.isActive])).toEqual([
                    ["Ativa", true, true],
                    ["Com fim adiante", true, true],
                    ["Desligada", false, false],
                    ["Futura", true, false],
                ]);
                throw rollback;
            }),
            rollback,
        );
    });
});
