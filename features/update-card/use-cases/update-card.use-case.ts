import { hasEntriesAfter, resolveEffectiveRule, sumEffectiveAmount } from "@/domain/agreements/core/agreement-ledger";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { planCardUpdate } from "@/domain/cards/core/card-update";
import type { CardEntity, CardRef } from "@/domain/cards/models/card.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { UpdateCardInput } from "../schemas/update-card.schema";

export type UpdateCardTx = {
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    rename: (id: number, contextId: number, name: string) => Promise<CardRef>;
    addAmountEntry: (entry: { agreementId: number; delta: number; effectiveAt: Date; reason: string }) => Promise<void>;
    saveRule: (rule: {
        agreementId: number;
        effectiveFrom: string;
        dueDay: number;
        dueMonth: number | null;
        closingDay: number | null;
        closingMonth: number | null;
    }) => Promise<void>;
};

export type UpdateCardDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<CardEntity | null>;
    runInTransaction: RunInTransaction<UpdateCardTx>;
};

export function makeUpdateCard({ findSpaceAccess, findByIdAndContextId, runInTransaction }: UpdateCardDeps) {
    return (session: Session, data: UpdateCardInput): Promise<Result<CardRef>> =>
        runWithSpaceAccess(
            session,
            { useCase: "UpdateCard", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os cartões deste contexto!" },
            findSpaceAccess,
            async () => {
                const card = await findByIdAndContextId(data.id, session.contextId);
                if (!card) return failure("Cartão não encontrado.");
                if (card.isArchived) return failure("Não é possível editar um cartão arquivado.");

                return success(
                    await runInTransaction(async (tx) => {
                        const contract = await tx.findContract(data.id, session.contextId);
                        if (!contract) throw new Error(`Cartão ${data.id} sem contrato`);

                        const now = new Date();
                        const rule = resolveEffectiveRule(contract.rules, now);
                        const plan = planCardUpdate(
                            {
                                limit: sumEffectiveAmount(contract.amountEntries, now),
                                closingDay: rule?.closingDay ?? null,
                                dueDay: rule?.dueDay ?? null,
                                hasScheduledLimit: hasEntriesAfter(contract.amountEntries, now),
                            },
                            data,
                        );

                        const updated = await tx.rename(data.id, session.contextId, plan.name);
                        if (plan.limitDelta !== 0) {
                            await tx.addAmountEntry({ agreementId: data.id, delta: plan.limitDelta, effectiveAt: now, reason: "Ajuste de limite" });
                        }
                        if (plan.rule) {
                            await tx.saveRule({ agreementId: data.id, effectiveFrom: toCivilString(now), ...plan.rule, dueMonth: null, closingMonth: null });
                        }
                        return updated;
                    }),
                );
            },
        );
}
