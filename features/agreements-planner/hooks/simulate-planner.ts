import { cardBalance } from "@/domain/cards/core/card-limit";
import type { CycleDirection } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { PLANNER_GROUP_BY_STATUS } from "../schemas/planner-group.schema";
import { comparePlannerCycles, toPlannerCycleRef } from "../schemas/planner-cycle.schema";
import type {
    PlannerBaseline,
    PlannerCycle,
    PlannerSimulation,
    PlannerSimulationAccountBalance,
    PlannerSimulationBalance,
    PlannerSimulationCategory,
    PlannerSimulationLimit,
} from "../types";

interface ChosenCycle {
    cycle: PlannerCycle;
    amount: number;
}

const toBalance = (before: number, change: number): PlannerSimulationBalance => ({ before, change, after: before + change });

/** O acordo pago no cartão não tira dinheiro da carteira agora: isso acontece quando a fatura for paga. */
const walletChange = ({ cycle, amount }: ChosenCycle) =>
    cycle.direction === "CREDIT" ? amount : cycle.card ? 0 : -amount;

/** O efeito dos ciclos escolhidos sobre as contas de hoje. Concluído não se simula. Nada é gravado. */
export function simulatePlanner(cycles: readonly PlannerCycle[], baseline: PlannerBaseline): PlannerSimulation {
    const chosen = cycles
        .filter(({ status }) => PLANNER_GROUP_BY_STATUS[status] !== "DONE")
        .toSorted(comparePlannerCycles)
        .map((cycle) => ({ cycle, amount: cycle.status === "UNRECORDED" ? cycle.amount : cycle.remaining }));

    const accounts = new Map(baseline.accounts.map((account) => [account.id, account]));
    const changes = chosen.flatMap(toAccountChange);
    const people = new Set(changes.map(({ party }) => party?.id));

    let walletsAfter = baseline.wallets;
    const steps = chosen.map((step) => {
        walletsAfter += walletChange(step);
        return { ...step, walletsAfter };
    });
    const totalOf = (direction: CycleDirection) =>
        chosen.reduce((total, { cycle, amount }) => total + (cycle.direction === direction ? amount : 0), 0);

    return {
        toPay: totalOf("DEBIT"),
        toReceive: totalOf("CREDIT"),
        wallets: toBalance(baseline.wallets, walletsAfter - baseline.wallets),
        steps,
        balances: groupBalances(changes, new Map(baseline.accounts.map(({ id, balance }) => [id, balance]))).map((balance) => ({
            ...balance,
            limit: balance.type === "CREDIT" ? toLimit(accounts.get(balance.target.id)?.limit ?? null, balance) : null,
        })),
        openWithPeople: baseline.openWithPeople.filter(({ partyId }) => people.has(partyId)),
        categories: groupCategories(chosen),
    };
}

type AccountChange = Pick<PlannerSimulationAccountBalance, "type" | "target" | "party" | "change"> & { ref: CycleRef };

/** A conta com saldo que o ciclo muda; a conta baixada pela carteira não tem linha. */
function toAccountChange({ cycle, amount }: ChosenCycle): AccountChange[] {
    const { agreement, card, counterparty, direction } = cycle;
    const ref = toPlannerCycleRef(cycle);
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
function toLimit(limit: number | null, { before, after }: PlannerSimulationBalance): PlannerSimulationLimit | null {
    if (!limit) return null;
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
function groupCategories(steps: ChosenCycle[]): PlannerSimulationCategory[] {
    const groups = new Map<number | null, Map<string, PlannerSimulationCategory>>();
    for (const { cycle, amount } of steps) {
        // As compras da fatura já contaram nas categorias.
        if (cycle.agreement.type === "CARD_INVOICE") continue;

        const { counterparty, category: target } = cycle;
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
            cycles: [...(current?.cycles ?? []), toPlannerCycleRef(cycle)],
        });
    }
    return [...groups.values()].flatMap((group) => [...group.values()]);
}
