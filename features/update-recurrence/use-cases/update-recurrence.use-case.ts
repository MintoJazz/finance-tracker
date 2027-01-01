import { planPaymentMethodChange } from "@/domain/agreements/core/plan-payment-method-change";
import type { NewSettlementRuleVersion, SettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import { assertPaymentMethod, type PaymentMethodPorts } from "@/domain/operations/core/assert-payment-method";
import { isClassificationEmpty, type CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { RecurrenceDomainError } from "@/domain/recurrences/core/recurrence-errors";
import type { RecurrenceEntity, RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { UpdateRecurrenceInput } from "../schemas/update-recurrence.schema";

export type UpdateRecurrenceTx = PaymentMethodPorts & {
    findSettlementRule: (agreementId: number, contextId: number) => Promise<SettlementRuleVersion | null>;
    saveSettlementRule: (rule: NewSettlementRuleVersion) => Promise<void>;
    deleteSettlementRules: (agreementId: number) => Promise<void>;
    findByIdAndContextId: (id: number, contextId: number) => Promise<RecurrenceEntity | null>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    hasLiveEntries: (balanceId: number, contextId: number) => Promise<boolean>;
    update: (id: number, contextId: number, data: { name: string; subcategoryId: number | null }) => Promise<RecurrenceRef>;
};

export type UpdateRecurrenceDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<UpdateRecurrenceTx>;
};

export function makeUpdateRecurrence({ findSpaceAccess, runInTransaction }: UpdateRecurrenceDeps) {
    return (session: Session, data: UpdateRecurrenceInput): Promise<Result<RecurrenceRef>> =>
        runWithSpaceAccess(session, { useCase: "UpdateRecurrence", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar as recorrências deste contexto!" }, findSpaceAccess, async () =>
            success(
                await runInTransaction(async (tx) => {
                    const existing = await tx.findByIdAndContextId(data.id, session.contextId);
                    if (!existing) throw new RecurrenceDomainError("Recorrência não encontrada.");
                    if (existing.isArchived) throw new RecurrenceDomainError("Não é possível editar uma recorrência arquivada.");

                    const isUnclassified = isClassificationEmpty(data);
                    // O que já foi lançado tem categoria; o acordo dele não fica sem (DIR-DB-010).
                    if (isUnclassified && (await tx.hasLiveEntries(data.id, session.contextId))) {
                        throw new RecurrenceDomainError("Esta recorrência já tem lançamentos. Troque a categoria, mas não a deixe em branco.");
                    }
                    const subcategoryId = isUnclassified ? null : await tx.resolveSubcategoryId(session.contextId, data);
                    const change = planPaymentMethodChange(await tx.findSettlementRule(data.id, session.contextId), data.paymentMethod);
                    if (change.type === "REMOVE") await tx.deleteSettlementRules(data.id);
                    if (change.type === "SET") {
                        const { method } = change;
                        const account = method.kind === "WALLET" ? await tx.findWallet(method.id, session.contextId) : await tx.findCard(method.id, session.contextId);
                        assertPaymentMethod(existing.direction === "CREDIT" ? "RECEIVE" : "PAY", method, account);
                        await tx.saveSettlementRule({ agreementId: data.id, destinationBalanceId: method.id, mode: "AUTO", effectiveFrom: toCivilString(new Date()) });
                    }
                    return tx.update(data.id, session.contextId, { name: data.name, subcategoryId });
                }),
            ),
        );
}
