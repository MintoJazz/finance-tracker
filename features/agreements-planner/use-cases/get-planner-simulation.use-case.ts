import { cardBalance } from "@/domain/cards/core/card-limit";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { CycleDirection } from "@/domain/cycles/models/cycle-list-item.schema";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import { PLANNER_GROUP_BY_STATUS } from "../schemas/planner-group.schema";
import type { PlannerCycleRef, PlannerSimulationInput } from "../schemas/planner-simulation.schema";
import type {
    PlannerCycle,
    PlannerSimulation,
    PlannerSimulationAccountBalance,
    PlannerSimulationBalance,
    PlannerSimulationCategory,
    PlannerSimulationLimit,
} from "../types";
import type { LoadOpenWithPeople } from "./load-open-with-people";
import type { LoadedPlannerCycle, LoadPlannerCycles } from "./load-planner-cycles";

export type GetPlannerSimulationDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    loadPlannerCycles: LoadPlannerCycles;
    listActiveWallets: (contextId: number) => Promise<WalletSummary[]>;
    listActiveCards: (contextId: number) => Promise<CardSummary[]>;
    sumByBalance: (balanceIds: number[]) => Promise<Map<number, number>>;
    loadOpenWithPeople: LoadOpenWithPeople;
    now?: () => Date;
};

interface Step extends LoadedPlannerCycle {
    amount: number;
}

const refOf = ({ agreement, from }: PlannerCycle): PlannerCycleRef => ({ type: agreement.type, id: agreement.target.id, from });

const toBalance = (before: number, change: number): PlannerSimulationBalance => ({ before, change, after: before + change });

/** O acordo pago no cartão não tira dinheiro da carteira agora: isso acontece quando a fatura for paga. */
const walletChange = ({ cycle, card, amount }: Step) =>
    cycle.direction === "CREDIT" ? amount : card ? 0 : -amount;

export function makeGetPlannerSimulation({
    findSpaceAccess,
    loadPlannerCycles,
    listActiveWallets,
    listActiveCards,
    sumByBalance,
    loadOpenWithPeople,
    now = () => new Date(),
}: GetPlannerSimulationDeps) {
    return (session: Session, { cycles: refs }: PlannerSimulationInput): Promise<Result<PlannerSimulation>> =>
        runWithSpaceAccess(session, { useCase: "GetPlannerSimulation", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar o planner deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;
            const [loaded, wallets] = await Promise.all([loadPlannerCycles(contextId, { refs }, now()), listActiveWallets(contextId)]);
            const chosen = loaded
                .filter(({ cycle }) => PLANNER_GROUP_BY_STATUS[cycle.status] !== "DONE")
                .map((item) => ({ ...item, amount: item.cycle.status === "UNRECORDED" ? item.cycle.amount : item.cycle.remaining }));

            const changes = chosen.flatMap(toAccountChange);
            const [before, cards, openWithPeople] = await Promise.all([
                sumByBalance([...new Set(changes.map(({ target }) => target.id))]),
                changes.some(({ type }) => type === "CREDIT") ? listActiveCards(contextId) : [],
                loadOpenWithPeople(contextId, [...new Set(changes.flatMap(({ party }) => (party ? [party.id] : [])))]),
            ]);
            const limits = new Map(cards.map(({ id, limit }) => [id, limit]));

            const walletsBefore = wallets.reduce((total, { amount }) => total + amount, 0);
            let walletsAfter = walletsBefore;
            const steps = chosen.map((step) => {
                walletsAfter += walletChange(step);
                return { cycle: step.cycle, amount: step.amount, walletsAfter };
            });
            const totalOf = (direction: CycleDirection) =>
                chosen.reduce((total, { cycle, amount }) => total + (cycle.direction === direction ? amount : 0), 0);

            return success({
                toPay: totalOf("DEBIT"),
                toReceive: totalOf("CREDIT"),
                wallets: toBalance(walletsBefore, walletsAfter - walletsBefore),
                steps,
                balances: groupBalances(changes, before).map((balance) => ({
                    ...balance,
                    limit: balance.type === "CREDIT" ? toLimit(limits.get(balance.target.id) ?? 0, balance) : null,
                })),
                openWithPeople,
                categories: groupCategories(chosen),
            });
        });
}

type AccountChange = Pick<PlannerSimulationAccountBalance, "type" | "target" | "party" | "change"> & { ref: PlannerCycleRef };

/** A conta com saldo que o ciclo muda; a conta baixada pela carteira não tem linha. */
function toAccountChange({ cycle, card, amount }: Step): AccountChange[] {
    const { agreement, counterparty, direction } = cycle;
    const ref = refOf(cycle);
    const isDebit = direction === "DEBIT";

    if (agreement.type === "CARD_INVOICE") {
        return [{ type: "CREDIT", target: agreement.target, party: null, change: amount, ref }];
    }
    if (card && isDebit) return [{ type: "CREDIT", target: card, party: null, change: -amount, ref }];
    if (!counterparty) return [];
    // Pagar diminui a dívida, que é negativa; receber diminui o que há a receber.
    return [
        {
            type: isDebit ? "PAYABLE" : "RECEIVABLE",
            target: agreement.target,
            party: counterparty.party,
            change: isDebit ? amount : -amount,
            ref,
        },
    ];
}

/** Zero é o cartão sem limite cadastrado: não há disponível para mostrar. */
function toLimit(limit: number, { before, after }: PlannerSimulationBalance): PlannerSimulationLimit | null {
    if (limit === 0) return null;
    const usedBefore = cardBalance(limit, before);
    const usedAfter = cardBalance(limit, after);
    const toSide = ({ usedLimit, availableLimit }: typeof usedBefore) => ({
        available: availableLimit,
        exceeded: Math.max(0, usedLimit - limit),
    });
    return { before: toSide(usedBefore), change: usedBefore.usedLimit - usedAfter.usedLimit, after: toSide(usedAfter) };
}

type AccountBalance = Omit<PlannerSimulationAccountBalance, "limit">;

function groupBalances(changes: AccountChange[], before: Map<number, number>): AccountBalance[] {
    const groups = new Map<number, AccountBalance>();
    for (const { change, ref, ...account } of changes) {
        const current = groups.get(account.target.id);
        groups.set(account.target.id, {
            ...account,
            ...toBalance(before.get(account.target.id) ?? 0, (current?.change ?? 0) + change),
            cycles: [...(current?.cycles ?? []), ref],
        });
    }
    return [...groups.values()];
}

/** Uma linha por categoria, efeito e momento; as da mesma categoria juntas, na ordem em que aparecem. */
function groupCategories(steps: Step[]): PlannerSimulationCategory[] {
    const groups = new Map<number | null, Map<string, PlannerSimulationCategory>>();
    for (const { cycle, category: target, amount } of steps) {
        // As compras da fatura já contaram nas categorias.
        if (cycle.agreement.type === "CARD_INVOICE") continue;

        const { counterparty } = cycle;
        const isDebit = cycle.direction === "DEBIT";
        const effect = isDebit ? "EXPENSE" : counterparty ? "RELIEF" : "INCOME";
        const timing = isDebit && counterparty?.mode === "MANUAL" ? "ON_RECEIPT" : "NOW";

        const group = groups.get(target?.id ?? null) ?? new Map<string, PlannerSimulationCategory>();
        groups.set(target?.id ?? null, group);

        const key = `${effect}:${timing}`;
        const current = group.get(key);
        group.set(key, {
            target,
            effect,
            timing,
            amount: (current?.amount ?? 0) + amount,
            cycles: [...(current?.cycles ?? []), refOf(cycle)],
        });
    }
    return [...groups.values()].flatMap((group) => [...group.values()]);
}
