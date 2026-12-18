import { planDeadlinesAdjustment } from "@/domain/agreements/core/plan-deadlines-adjustment";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import { resolveCycleEnd } from "@/domain/cycles/core/cycle-end";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { AdjustCardDeadlinesInput } from "../schemas/adjust-card-deadlines.schema";

export type AdjustCardDeadlinesTx = {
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

export type AdjustCardDeadlinesDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<CardEntity | null>;
    runInTransaction: RunInTransaction<AdjustCardDeadlinesTx>;
    now?: () => Date;
};

export interface AdjustCardDeadlinesResult {
    id: number;
    name: string;
    /** Dia civil (YYYY-MM-DD) em que a nova regra passa a valer. */
    effectiveFrom: string;
}

export function makeAdjustCardDeadlines({ findSpaceAccess, findByIdAndContextId, runInTransaction, now = () => new Date() }: AdjustCardDeadlinesDeps) {
    return (session: Session, { id, closingDay, dueDay, ...effective }: AdjustCardDeadlinesInput): Promise<Result<AdjustCardDeadlinesResult>> =>
        runWithSpaceAccess(
            session,
            { useCase: "AdjustCardDeadlines", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os cartões deste contexto!" },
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

                        const plan = planDeadlinesAdjustment({
                            contract,
                            deadlines: { closingDay, dueDay },
                            hasClosing: true,
                            effective,
                            today,
                            cycleEndOf: (rule, day) => resolveCycleEnd(contract, rule, day),
                        });
                        await tx.saveRule({ agreementId: id, effectiveFrom: plan.effectiveFrom, ...plan.rule });
                        return { id, name: card.name, effectiveFrom: plan.effectiveFrom };
                    }),
                );
            },
        );
}
