import { afterAll, describe, expect, it } from "vitest";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { bindCategoryRepository } from "@/domain/categories/infra/instances";
import { bindRecurrenceRepository } from "@/domain/recurrences/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { RecurrencePrismaQueries } from "@/domain/recurrences/infra/repositories/recurrence-prisma.queries";
import { bindWalletRepository } from "@/domain/wallets/infra/instances";
import { getCreateRecurrenceDefaults } from "@/features/create-recurrence/components/form-defaults";
import { makeCreateRecurrence } from "@/features/create-recurrence/use-cases/create-recurrence.use-case";
import { makeUpdateRecurrence } from "@/features/update-recurrence/use-cases/update-recurrence.use-case";
import { prisma } from "@/lib/server/prisma";

class Rollback extends Error {}

/** Da criação à edição, com o banco: a transação sempre sofre rollback. */
describe("Meio de pagamento da recorrência", () => {
    afterAll(() => prisma.$disconnect());

    it("grava a sugestão, troca, mantém quando não vem e tira", async () => {
        await prisma
            .$transaction(
                async (tx) => {
                    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-recurrence-payment" } });
                    const account = async (name: string, balanceType: "WALLET" | "CREDIT"): Promise<PaymentMethodRef> => {
                        const { id } = await tx.balance.create({ data: { contextId, name, balanceType } });
                        return { id, kind: balanceType };
                    };
                    const wallet = await account("Conta", "WALLET");
                    const card = await account("Nubank", "CREDIT");

                    const { findSettlementRule, saveSettlementRule, deleteSettlementRules } = bindAgreementRepository(tx);
                    const recurrences = bindRecurrenceRepository(tx);
                    const ports = {
                        resolveSubcategoryId: bindCategoryRepository(tx).resolveSubcategoryId,
                        create: recurrences.create,
                        update: recurrences.update,
                        hasLiveEntries: bindMovementRepository(tx).hasLiveEntries,
                        findByIdAndContextId: recurrences.findByIdAndContextId,
                        findWallet: bindWalletRepository(tx).findByIdAndContextId,
                        findCard: bindCardRepository(tx).findByIdAndContextId,
                        findSettlementRule,
                        saveSettlementRule,
                        deleteSettlementRules,
                    };
                    const deps = {
                        findSpaceAccess: async () => ({ canManageBalances: true }),
                        runInTransaction: <T>(work: (client: typeof ports) => Promise<T>) => work(ports),
                    };
                    const session = { contextId, partyId: 1 };
                    const draft = (name: string) => ({ name, color: "#06B6D4", icon: "Tag" });

                    const created = await makeCreateRecurrence(deps)(session, {
                        ...getCreateRecurrenceDefaults({ name: "Streaming", amount: 5000, startDate: "2026-01-10", hasCategory: true, newCategory: draft("Lazer"), newSubcategory: draft("Vídeo") }),
                        paymentMethod: card,
                    });
                    if (!created.success) throw new Error(created.error);
                    const { id } = created.data;

                    const queries = new RecurrencePrismaQueries({ toSubcategoryOption, findOverdueBalanceIds: async () => [] }, tx);
                    const read = async () => (await queries.findRecurrenceById(id, contextId))?.paymentMethod ?? null;
                    expect(await read()).toMatchObject({ ...card, name: "Nubank" });

                    const { parentId: subcategoryId } = await tx.balance.findUniqueOrThrow({ where: { id } });
                    const { parentId: categoryId } = await tx.balance.findUniqueOrThrow({ where: { id: subcategoryId! } });
                    const edit = (change: { paymentMethod?: PaymentMethodRef | null }) => makeUpdateRecurrence(deps)(session, { id, name: "Streaming", hasCategory: true, categoryId, subcategoryId, ...change });

                    expect((await edit({ paymentMethod: wallet })).success).toBe(true);
                    expect(await read()).toMatchObject({ ...wallet, name: "Conta" });
                    expect((await edit({})).success).toBe(true);
                    expect(await read()).toMatchObject(wallet);
                    expect((await edit({ paymentMethod: null })).success).toBe(true);
                    expect(await read()).toBeNull();
                    throw new Rollback();
                },
                { timeout: 60_000 },
            )
            .catch((error) => {
                if (!(error instanceof Rollback)) throw error;
            });
    });
});
