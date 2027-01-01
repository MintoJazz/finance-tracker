import { resolveSettlementRoute, type SettlementRoute } from "@/domain/agreements/core/settlement-route";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import { readOneTime, type OneTimeState } from "@/domain/cycles/core/plan-one-time-edit";
import type { DirectEntryNature } from "@/domain/movements/models/direct-entry.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import type { AccountKind } from "@/domain/operations/models/operation-draft.schema";
import { DomainError } from "@/lib/domain-error";

export type LoadOneTimeTx = {
    listAgreementAccounts: (contextId: number) => Promise<AgreementAccount[]>;
    listSettlementLinks: (balanceIds: number[], contextId: number) => Promise<SettlementLink[]>;
    findContract: (balanceId: number, contextId: number) => Promise<Pick<AgreementContract, "amountEntries"> | null>;
    listLiveEntries: (balanceId: number, contextId: number, period: null) => Promise<LiveEntry[]>;
};

export interface OneTimeToEdit {
    name: string;
    nature: DirectEntryNature;
    /** A subcategoria do acordo. */
    categoryId: number | null;
    /** O meio de pagamento sugerido. */
    account: { id: number; kind: AccountKind } | null;
    state: OneTimeState;
}

const NATURE: Partial<Record<AgreementAccount["type"], DirectEntryNature>> = { PAYABLE: "PAY", RECEIVABLE: "RECEIVE" };

const accountOf = (route: SettlementRoute): OneTimeToEdit["account"] => {
    if (route.kind === "CARD") return { id: route.cardId, kind: "CREDIT" };
    return route.kind === "WALLET" && route.walletId !== null ? { id: route.walletId, kind: "WALLET" } : null;
};

/** O pontual como está gravado. Recusa o que não é pontual, o cancelado, o de outro espaço e o acordo com outra pessoa. */
export async function loadOneTime(tx: LoadOneTimeTx, contextId: number, id: number): Promise<OneTimeToEdit> {
    const accounts = await tx.listAgreementAccounts(contextId);
    const account = accounts.find((candidate) => candidate.id === id);
    const nature = account?.contract.frequency === "ONCE" ? NATURE[account.type] : undefined;
    if (!account || !nature) throw new DomainError("Este lançamento não existe mais. Atualize a página e tente de novo.");

    const links = await tx.listSettlementLinks(accounts.map((candidate) => candidate.id), contextId);
    const route = resolveSettlementRoute(id, contextId, links);
    if (route.kind === "OTHER_SPACE") throw new DomainError("Este lançamento é com outra pessoa e não pode ser editado por aqui.");

    const contract = await tx.findContract(id, contextId);
    const terms = { amount: (contract?.amountEntries ?? []).reduce((sum, { amount }) => sum + amount, 0), dueDate: account.contract.startsAt };

    return {
        name: account.name,
        nature,
        categoryId: account.category?.id ?? null,
        account: accountOf(route),
        state: readOneTime(id, nature === "PAY" ? "DEBIT" : "CREDIT", await tx.listLiveEntries(id, contextId, null), terms),
    };
}
