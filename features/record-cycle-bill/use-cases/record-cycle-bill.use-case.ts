import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import { planCycleBill } from "@/domain/cycles/core/plan-unrecorded-cycle";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { buildLedgerEntry } from "@/domain/movements/core/build-ledger-entry";
import type { EntryRecord } from "@/domain/movements/models/entry.schema";
import { toCivilString } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { RecordCycleBillInput } from "../schemas/record-cycle-bill.schema";

export type RecordCycleBillTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    loadCycle: (contextId: number, ref: CycleRef, today: Date) => Promise<{ cycle: CycleToPay }>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    /** Grava a categoria no acordo que ainda não tem. */
    setAgreementCategory: (agreementId: number, contextId: number, categoryId: number) => Promise<void>;
    createEntry: (contextId: number, entry: EntryRecord) => Promise<{ id: number }>;
};

export type RecordCycleBillDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<RecordCycleBillTx>;
    now?: () => Date;
};

/**
 * "Ainda vou pagar" ou "ainda vou receber": registra a conta do ciclo vencido, sem pagamento, e ele passa a Atrasado
 * (`DIR-DOM-042`). O valor vale só neste ciclo; a categoria, pedida quando falta, fica no acordo (`DEC-039`).
 */
export function makeRecordCycleBill({ findSpaceAccess, runInTransaction, now = () => new Date() }: RecordCycleBillDeps) {
    return (session: Session, { cycle: ref, amount, hasCategory, ...classification }: RecordCycleBillInput): Promise<Result<void>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "RecordCycleBill",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para registrar contas neste contexto!",
            },
            findSpaceAccess,
            async () => {
                const { contextId } = session;
                const today = now();
                await runInTransaction(async (tx) => {
                    // Um pagamento ou uma dispensa ao mesmo tempo espera a vez; o que vale é o que se lê depois da trava.
                    await tx.lockBalance(contextId, ref.id);
                    const { cycle } = await tx.loadCycle(contextId, ref, today);
                    // A categoria que o acordo ganhou nesse meio tempo não é trocada pela escolhida aqui.
                    if (hasCategory && cycle.categoryId !== null) {
                        throw new DomainError("Este acordo ganhou uma categoria enquanto a tela estava aberta. Feche e tente de novo.");
                    }

                    const chosenId = hasCategory ? await tx.resolveSubcategoryId(contextId, classification) : null;
                    const bill = planCycleBill({ ...cycle, categoryId: cycle.categoryId ?? chosenId }, amount, toCivilString(today));
                    if (chosenId !== null) await tx.setAgreementCategory(ref.id, contextId, chosenId);
                    await tx.createEntry(contextId, buildLedgerEntry(bill));
                });
                return success(undefined);
            },
        );
}
