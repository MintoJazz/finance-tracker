import { planDeadlinesAdjustment } from "@/domain/agreements/core/plan-deadlines-adjustment";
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
import type { AdjustRecurrenceDeadlinesInput } from "../schemas/adjust-recurrence-deadlines.schema";

export type AdjustRecurrenceDeadlinesTx = {
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    saveRule: (rule: {
        agreementId: number;
        effectiveFrom: string;
        dueDay: number;
        dueMonth: number | null;
        closingDay: number | null;
        closingMonth: number | null;
    }) => Promise<void>;
};

export type AdjustRecurrenceDeadlinesDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<RecurrenceEntity | null>;
    runInTransaction: RunInTransaction<AdjustRecurrenceDeadlinesTx>;
    now?: () => Date;
};

export interface AdjustRecurrenceDeadlinesResult {
    id: number;
    name: string;
    effectiveFrom: string;
}

export function makeAdjustRecurrenceDeadlines({ findSpaceAccess, findByIdAndContextId, runInTransaction, now = () => new Date() }: AdjustRecurrenceDeadlinesDeps) {
    return (session: Session, { id, hasCustomClosingDate, ...data }: AdjustRecurrenceDeadlinesInput): Promise<Result<AdjustRecurrenceDeadlinesResult>> =>
        runWithSpaceAccess(session, { useCase: "AdjustRecurrenceDeadlines", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar as recorrências deste contexto!" }, findSpaceAccess, async () => {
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

                    const plan = planDeadlinesAdjustment({
                        contract,
                        deadlines: data,
                        hasClosing: Boolean(hasCustomClosingDate),
                        effective: data,
                        today,
                        cycleEndOf: (rule, day) => resolveCycleEnd(contract, rule, day),
                    });
                    await tx.saveRule({ agreementId: id, effectiveFrom: plan.effectiveFrom, ...plan.rule });
                    return { id: id, name: recurrence.name, effectiveFrom: plan.effectiveFrom };
                })
            );
        });
}
