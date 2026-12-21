import { planAmountAdjustment } from "@/domain/agreements/core/plan-amount-adjustment";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import type { EffectiveFromValues } from "@/domain/agreements/models/effective-from.schema";
import { resolveCycleEnd } from "@/domain/cycles/core/cycle-end";
import type { RecurrenceEntity } from "@/domain/recurrences/models/recurrence.schema";
import { toCivilString } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { AdjustRecurrenceAmountInput } from "../schemas/adjust-recurrence-amount.schema";

export type AdjustRecurrenceAmountTx = {
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    addAmountEntry: (entry: { agreementId: number; delta: number; effectiveAt: Date; reason: string }) => Promise<void>;
};

export type AdjustRecurrenceAmountDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<RecurrenceEntity | null>;
    runInTransaction: RunInTransaction<AdjustRecurrenceAmountTx>;
    now?: () => Date;
};

export interface AdjustRecurrenceAmountResult {
    id: number;
    name: string;
    effectiveAt: string;
    amount: number;
    delta: number;
}

export function makeAdjustRecurrenceAmount({ findSpaceAccess, findByIdAndContextId, runInTransaction, now = () => new Date() }: AdjustRecurrenceAmountDeps) {
    return (session: Session, { id, amount, reason, ...effective }: AdjustRecurrenceAmountInput): Promise<Result<AdjustRecurrenceAmountResult>> =>
        runWithSpaceAccess(session, { useCase: "AdjustRecurrenceAmount", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar as recorrências deste contexto!" }, findSpaceAccess, async () => {
            const recurrence = await findByIdAndContextId(id, session.contextId);
            if (!recurrence) return failure("Recorrência não encontrada.");
            if (recurrence.isArchived) return failure("Não é possível ajustar uma recorrência arquivada.");

            const today = now();
            return success(
                await runInTransaction(async (tx) => {
                    const contract = await tx.findContract(id, session.contextId);
                    if (!contract) throw new Error(`Recorrência ${id} sem contrato`);
                    if (contract.endsAt !== null && contract.endsAt < toCivilString(today)) {
                        throw new DomainError("Não é possível ajustar uma recorrência encerrada.");
                    }

                    const plan = planAmountAdjustment({
                        contract,
                        amount,
                        effective,
                        today,
                        cycleEndOf: (rule, day) => resolveCycleEnd(contract, rule, day),
                    });
                    await tx.addAmountEntry({
                        agreementId: id,
                        delta: plan.delta,
                        effectiveAt: plan.effectiveAt,
                        reason: reason?.trim() || "Ajuste de valor",
                    });
                    return { id: id, name: recurrence.name, effectiveAt: plan.effectiveDay, amount, delta: plan.delta };
                })
            );
        });
}
