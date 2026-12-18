import { planDeadlinesAdjustment, type DeadlinesInput } from "@/domain/agreements/core/plan-deadlines-adjustment";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import type { EffectiveFromValues } from "@/domain/agreements/models/effective-from.schema";
import { resolveCycleEnd } from "@/domain/cycles/core/cycle-end";
import { toCivilString } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success, type Result } from "@/types/result.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { IRecurrenceRepository } from "../interfaces/recurrence-repository.interface";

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

export interface AdjustRecurrenceDeadlinesDTO {
    session: SessionPayload;
    balanceId: number;
    data: EffectiveFromValues & DeadlinesInput & { hasCustomClosingDate?: boolean };
}

export interface AdjustRecurrenceDeadlinesResult {
    id: number;
    name: string;
    effectiveFrom: string;
}

export class AdjustRecurrenceDeadlinesUseCase {
    constructor(
        private readonly recurrences: Pick<IRecurrenceRepository, "findByIdAndContextId">,
        private readonly runInTransaction: RunInTransaction<AdjustRecurrenceDeadlinesTx>,
        private readonly getSpaceAccess: ISpaceAccessProvider,
        private readonly now: () => Date = () => new Date()
    ) {}

    async execute({ session, balanceId, data }: AdjustRecurrenceDeadlinesDTO): Promise<Result<AdjustRecurrenceDeadlinesResult>> {
        try {
            const access = await this.getSpaceAccess.execute(session);
            if (!access.success) {
                console.warn(`[AdjustRecurrenceDeadlinesUseCase] Falha de acesso ao espaço para partyId=${session.partyId}, contextId=${session.contextId}:`, access.error);
                return failure(access.error!);
            }
            if (!access.data.canManageBalances) {
                console.warn(`[AdjustRecurrenceDeadlinesUseCase] Permissão canManageBalances negada para partyId=${session.partyId}, contextId=${session.contextId}`);
                return failure("Sem permissão para gerenciar as recorrências deste contexto!");
            }

            const recurrence = await this.recurrences.findByIdAndContextId(balanceId, session.contextId);
            if (!recurrence) return failure("Recorrência não encontrada.");
            if (recurrence.isArchived) return failure("Não é possível ajustar uma recorrência arquivada.");

            const today = this.now();
            return success(
                await this.runInTransaction(async (tx) => {
                    const contract = await tx.findContract(balanceId, session.contextId);
                    if (!contract) throw new Error(`Recorrência ${balanceId} sem contrato`);
                    if (contract.endsAt !== null && contract.endsAt < toCivilString(today)) {
                        throw new DomainError("Não é possível ajustar uma recorrência encerrada.");
                    }

                    const plan = planDeadlinesAdjustment({
                        contract,
                        deadlines: data,
                        hasClosing: Boolean(data.hasCustomClosingDate),
                        effective: data,
                        today,
                        cycleEndOf: (rule, day) => resolveCycleEnd(contract, rule, day),
                    });
                    await tx.saveRule({ agreementId: balanceId, effectiveFrom: plan.effectiveFrom, ...plan.rule });
                    return { id: balanceId, name: recurrence.name, effectiveFrom: plan.effectiveFrom };
                })
            );
        } catch (err) {
            if (err instanceof DomainError) return failure(err.message);
            console.error("[AdjustRecurrenceDeadlinesUseCase] Falha crítica:", err);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}
