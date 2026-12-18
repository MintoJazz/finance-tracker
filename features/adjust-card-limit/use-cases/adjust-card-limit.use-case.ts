import { planAmountAdjustment } from "@/domain/agreements/core/plan-amount-adjustment";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import type { AmountAdjustmentInput } from "@/domain/agreements/models/amount-adjustment.schema";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import { resolveCycleEnd } from "@/domain/cycles/core/cycle-end";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type AdjustCardLimitTx = {
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    addAmountEntry: (entry: { agreementId: number; delta: number; effectiveAt: Date; reason: string }) => Promise<void>;
};

export type AdjustCardLimitDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<CardEntity | null>;
    runInTransaction: RunInTransaction<AdjustCardLimitTx>;
    now?: () => Date;
};

export interface AdjustCardLimitResult {
    id: number;
    name: string;
    /** Dia civil (YYYY-MM-DD) em que o novo limite passa a valer. */
    effectiveAt: string;
    amount: number;
    /** Variação gravada no livro de valores. */
    delta: number;
}

export function makeAdjustCardLimit({ findSpaceAccess, findByIdAndContextId, runInTransaction, now = () => new Date() }: AdjustCardLimitDeps) {
    return (session: Session, { id, amount, reason, ...effective }: AmountAdjustmentInput): Promise<Result<AdjustCardLimitResult>> =>
        runWithSpaceAccess(
            session,
            { useCase: "AdjustCardLimit", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os cartões deste contexto!" },
            findSpaceAccess,
            async () => {
                const card = await findByIdAndContextId(id, session.contextId);
                if (!card) return failure("Cartão não encontrado.");
                if (card.isArchived) return failure("Não é possível ajustar um cartão arquivado.");

                const today = now();
                return success(
                    await runInTransaction(async (tx) => {
                        const contract = await tx.findContract(id, session.contextId);
                        if (!contract) throw new Error(`Cartão ${id} sem contrato`);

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
                            reason: reason?.trim() || "Ajuste de limite",
                        });
                        return { id, name: card.name, effectiveAt: plan.effectiveDay, amount, delta: plan.delta };
                    }),
                );
            },
        );
}
