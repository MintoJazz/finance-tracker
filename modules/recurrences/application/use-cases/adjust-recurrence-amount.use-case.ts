import { planAmountAdjustment } from "@/domain/agreements/core/plan-amount-adjustment";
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

export type AdjustRecurrenceAmountTx = {
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    addAmountEntry: (entry: { agreementId: number; delta: number; effectiveAt: Date; reason: string }) => Promise<void>;
};

export interface AdjustRecurrenceAmountDTO {
    session: SessionPayload;
    balanceId: number;
    data: EffectiveFromValues & {
        /** Novo valor esperado ABSOLUTO, em centavos. */
        amount: number;
        reason?: string | null;
    };
}

export interface AdjustRecurrenceAmountResult {
    id: number;
    name: string;
    effectiveAt: string;
    amount: number;
    delta: number;
}

export class AdjustRecurrenceAmountUseCase {
    constructor(
        private readonly recurrences: Pick<IRecurrenceRepository, "findByIdAndContextId">,
        private readonly runInTransaction: RunInTransaction<AdjustRecurrenceAmountTx>,
        private readonly getSpaceAccess: ISpaceAccessProvider,
        private readonly now: () => Date = () => new Date()
    ) {}

    async execute({ session, balanceId, data }: AdjustRecurrenceAmountDTO): Promise<Result<AdjustRecurrenceAmountResult>> {
        try {
            const access = await this.getSpaceAccess.execute(session);
            if (!access.success) {
                console.warn(`[AdjustRecurrenceAmountUseCase] Falha de acesso ao espaço para partyId=${session.partyId}, contextId=${session.contextId}:`, access.error);
                return failure(access.error!);
            }
            if (!access.data.canManageBalances) {
                console.warn(`[AdjustRecurrenceAmountUseCase] Permissão canManageBalances negada para partyId=${session.partyId}, contextId=${session.contextId}`);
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

                    const plan = planAmountAdjustment({
                        contract,
                        amount: data.amount,
                        effective: data,
                        today,
                        cycleEndOf: (rule, day) => resolveCycleEnd(contract, rule, day),
                    });
                    await tx.addAmountEntry({
                        agreementId: balanceId,
                        delta: plan.delta,
                        effectiveAt: plan.effectiveAt,
                        reason: data.reason?.trim() || "Ajuste de valor",
                    });
                    return { id: balanceId, name: recurrence.name, effectiveAt: plan.effectiveDay, amount: data.amount, delta: plan.delta };
                })
            );
        } catch (err) {
            if (err instanceof DomainError) return failure(err.message);
            console.error("[AdjustRecurrenceAmountUseCase] Falha crítica:", err);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}
