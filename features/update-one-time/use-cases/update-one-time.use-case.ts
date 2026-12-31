import { buildOneTimeAccrual } from "@/domain/agreements/core/one-time-agreement";
import type { NewSettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import { assertCardAcceptsEntry } from "@/domain/cards/core/card-entry-rule";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { planOneTimeEdit } from "@/domain/cycles/core/plan-one-time-edit";
import { buildLedgerEntry } from "@/domain/movements/core/build-ledger-entry";
import type { EntryRecord } from "@/domain/movements/models/entry.schema";
import { assertWalletAcceptsEntry } from "@/domain/wallets/core/wallet-entry-rule";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import { civilToLocalNoon } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { UpdateOneTimeInput } from "../schemas/update-one-time.schema";
import { loadOneTime, type LoadOneTimeTx, type OneTimeToEdit } from "./load-one-time";

export type UpdateOneTimeTx = LoadOneTimeTx & {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    findWallet: (id: number, contextId: number) => Promise<WalletEntity | null>;
    findCard: (id: number, contextId: number) => Promise<CardEntity | null>;
    updateAccount: (balanceId: number, contextId: number, data: { name: string; parentId: number }) => Promise<void>;
    renameLiveEntries: (balanceId: number, contextId: number, description: string) => Promise<void>;
    reclassifyAccrual: (contextId: number, entryId: number, categoryId: number) => Promise<void>;
    createReversal: (contextId: number, entryId: number) => Promise<{ id: number }>;
    createEntry: (contextId: number, entry: EntryRecord) => Promise<{ id: number }>;
    moveOneTime: (agreementId: number, dueDate: string) => Promise<void>;
    addAmountEntry: (entry: { agreementId: number; delta: number; effectiveAt: Date; reason: string }) => Promise<void>;
    deleteSettlementRules: (agreementId: number) => Promise<void>;
    saveSettlementRule: (rule: NewSettlementRuleVersion) => Promise<void>;
};

export type UpdateOneTimeDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<UpdateOneTimeTx>;
};

type Account = OneTimeToEdit["account"];

/** O meio de pagamento novo precisa existir e estar ativo; receber num cartão não existe. */
async function assertAccount(tx: UpdateOneTimeTx, contextId: number, nature: OneTimeToEdit["nature"], account: Account) {
    if (!account) return;
    if (account.kind === "WALLET") assertWalletAcceptsEntry(await tx.findWallet(account.id, contextId));
    else if (nature === "RECEIVE") throw new DomainError("Uma conta a receber não pode ser recebida num cartão.");
    else assertCardAcceptsEntry(await tx.findCard(account.id, contextId));
}

/**
 * Edita o pontual numa gravação só: descrição e categoria no lugar; valor e data por estorno e novo
 * lançamento (`DIR-DOM-027`); o meio de pagamento troca a sugestão. Grava apenas o que mudou.
 */
export function makeUpdateOneTime({ findSpaceAccess, runInTransaction }: UpdateOneTimeDeps) {
    return (session: Session, { id, description, terms, ...classification }: UpdateOneTimeInput): Promise<Result<void>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "UpdateOneTime",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para editar acordos neste contexto!",
            },
            findSpaceAccess,
            async () => {
                const { contextId } = session;
                await runInTransaction(async (tx) => {
                    // Um pagamento ao mesmo tempo espera a vez; o que vale é o que se lê depois da trava.
                    await tx.lockBalance(contextId, id);
                    const { name, nature, categoryId, account, state } = await loadOneTime(tx, contextId, id);

                    const next = terms ?? { ...state, account };
                    const rewrite = planOneTimeEdit(state, next);
                    const isNewAccount = next.account?.id !== account?.id;
                    if (isNewAccount) {
                        if (state.isSettled) throw new DomainError("Este acordo já está pago. Para mudar o meio de pagamento, desfaça primeiro o pagamento.");
                        await assertAccount(tx, contextId, nature, next.account);
                    }

                    // A categoria atual pode estar arquivada: só se confere a que mudou.
                    const keepsCategory = !classification.newCategory && !classification.newSubcategory && classification.subcategoryId === categoryId;
                    const parentId = keepsCategory && categoryId !== null ? categoryId : await tx.resolveSubcategoryId(contextId, classification);

                    if (description !== name || parentId !== categoryId) await tx.updateAccount(id, contextId, { name: description, parentId });
                    if (description !== name) await tx.renameLiveEntries(id, contextId, description);
                    if (parentId !== categoryId) await tx.reclassifyAccrual(contextId, state.accrualId, parentId);

                    if (rewrite) {
                        const { amount, dueDate } = next;
                        await tx.createReversal(contextId, rewrite.reverse);
                        await tx.createEntry(contextId, buildLedgerEntry(buildOneTimeAccrual({ nature, name: description, amount, dueDate }, id, parentId)));
                        if (dueDate !== state.dueDate) await tx.moveOneTime(id, dueDate);
                        if (rewrite.amountDelta !== 0) {
                            await tx.addAmountEntry({ agreementId: id, delta: rewrite.amountDelta, effectiveAt: civilToLocalNoon(dueDate), reason: "Ajuste de valor" });
                        }
                    }

                    if (isNewAccount) {
                        await tx.deleteSettlementRules(id);
                        if (next.account) await tx.saveSettlementRule({ agreementId: id, destinationBalanceId: next.account.id, mode: "AUTO", effectiveFrom: next.dueDate });
                    }
                });
                return success(undefined);
            },
        );
}
