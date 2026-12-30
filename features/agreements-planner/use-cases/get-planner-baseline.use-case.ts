import { resolveSettlementRoute } from "@/domain/agreements/core/settlement-route";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { PlannerBaselineInput } from "../schemas/planner-cycle.schema";
import type { PlannerBaselineAnswer } from "../types";
import type { LoadPlannerCycles } from "./load-planner-cycles";
import { sumOpenWithPeople } from "./open-with-people";

export type GetPlannerBaselineDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    loadPlannerCycles: LoadPlannerCycles;
    listAgreementAccounts: (contextId: number) => Promise<AgreementAccount[]>;
    listSettlementLinks: (balanceIds: number[], contextId: number) => Promise<SettlementLink[]>;
    listActiveWallets: (contextId: number) => Promise<WalletSummary[]>;
    listActiveCards: (contextId: number) => Promise<CardSummary[]>;
    sumByBalance: (balanceIds: number[]) => Promise<Map<number, number>>;
    now?: () => Date;
};

/** De onde a simulação parte, e os ciclos já escolhidos relidos, que podem ser de qualquer período. */
export function makeGetPlannerBaseline({
    findSpaceAccess,
    loadPlannerCycles,
    listAgreementAccounts,
    listSettlementLinks,
    listActiveWallets,
    listActiveCards,
    sumByBalance,
    now = () => new Date(),
}: GetPlannerBaselineDeps) {
    return (session: Session, { cycles: refs }: PlannerBaselineInput): Promise<Result<PlannerBaselineAnswer>> =>
        runWithSpaceAccess(session, { useCase: "GetPlannerBaseline", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar o planner deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;
            const [cycles, accounts, wallets, cards] = await Promise.all([
                loadPlannerCycles(contextId, { refs }, now()),
                listAgreementAccounts(contextId),
                listActiveWallets(contextId),
                listActiveCards(contextId),
            ]);
            const links = await listSettlementLinks(accounts.map(({ id }) => id), contextId);

            // As contas que a simulação mostra: os cartões e as ligadas a outro espaço.
            const shown = accounts.flatMap(({ id, type }) => {
                const route = resolveSettlementRoute(id, contextId, links);
                const partyId = route.kind === "OTHER_SPACE" ? route.contextId : null;
                return type === "CREDIT" || partyId !== null ? [{ id, type, partyId }] : [];
            });
            const balances = await sumByBalance(shown.map(({ id }) => id));
            const limits = new Map(cards.map(({ id, limit }) => [id, limit]));

            return success({
                cycles,
                baseline: {
                    wallets: wallets.reduce((total, { amount }) => total + amount, 0),
                    accounts: shown.map(({ id }) => ({ id, balance: balances.get(id) ?? 0, limit: limits.get(id) ?? null })),
                    openWithPeople: sumOpenWithPeople(shown, balances),
                },
            });
        });
}
