import type { AgreementLedger } from "@/types/agreement-ledger.types";
import { planCardUpdate } from "@/domain/cards/core/card-update";
import type { CardEntity, CardRef } from "@/domain/cards/models/card.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { UpdateCardInput } from "../schemas/update-card.schema";

export type CardAgreementHistory = {
    amountEntries: { amount: number; effectiveAt: Date }[];
    rules: { effectiveFrom: Date; closingDay: number | null; dueDay: number }[];
};

export type UpdateCardTx = {
    findAgreementHistory: (id: number, contextId: number) => Promise<CardAgreementHistory | null>;
    rename: (id: number, contextId: number, name: string) => Promise<CardRef>;
    addLimitDelta: (agreementId: number, amount: number) => Promise<void>;
    saveRule: (agreementId: number, effectiveDay: string, days: { closingDay: number; dueDay: number }) => Promise<void>;
};

export type UpdateCardDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<CardEntity | null>;
    ledger: AgreementLedger;
    runInTransaction: RunInTransaction<UpdateCardTx>;
};

export function makeUpdateCard({ findSpaceAccess, findByIdAndContextId, ledger, runInTransaction }: UpdateCardDeps) {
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
                        const history = await tx.findAgreementHistory(data.id, session.contextId);
                        if (!history) throw new Error(`Cartão ${data.id} sem contrato`);

                        const now = new Date();
                        const rule = ledger.resolveEffectiveRule(history.rules);
                        const plan = planCardUpdate(
                            {
                                limit: ledger.sumEffectiveAmount(history.amountEntries),
                                closingDay: rule?.closingDay ?? null,
                                dueDay: rule?.dueDay ?? null,
                                hasScheduledLimit: ledger.hasEntriesAfter(history.amountEntries, now),
                            },
                            data,
                        );

                        const updated = await tx.rename(data.id, session.contextId, plan.name);
                        if (plan.limitDelta !== 0) await tx.addLimitDelta(data.id, plan.limitDelta);
                        if (plan.rule) await tx.saveRule(data.id, toCivilString(now), plan.rule);
                        return updated;
                    }),
                );
            },
        );
}
