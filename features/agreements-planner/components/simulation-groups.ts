import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { plannerCycleKey, plannerCycleRefKey } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import type {
    PlannerCycle,
    PlannerSimulation,
    PlannerSimulationAccountBalance,
    PlannerSimulationCategory,
    PlannerSimulationStep,
} from "@/features/agreements-planner/types";
import type { EntityOption } from "@/types/entity.types";

/** Sem lançamento no ciclo, o valor é só o previsto. */
const FORECAST_STATUSES: readonly CycleStatus[] = ["PROJECTED", "OPEN", "UNRECORDED"];

const isRecorded = ({ cycle }: PlannerSimulationStep) => !FORECAST_STATUSES.includes(cycle.status);

export interface SimulationEntry {
    key: string;
    step: PlannerSimulationStep;
    isForecast: boolean;
}

export interface SimulationAccountEntry extends SimulationEntry {
    /** Com o sinal da mudança no saldo da conta. */
    change: number;
    /** O ciclo já tem lançamento, então o valor dele está no saldo de hoje. */
    isRecorded: boolean;
}

/** Um cartão ou tudo o que corre com a mesma pessoa no mesmo sentido. */
export interface SimulationAccountGroup {
    key: string;
    type: PlannerSimulationAccountBalance["type"];
    /** O cartão ou a pessoa. */
    target: EntityOption;
    before: number;
    change: number;
    after: number;
    limit: PlannerSimulationAccountBalance["limit"];
    /** Tudo o que está em aberto com a pessoa neste sentido, além dos escolhidos; zero no cartão. */
    openToday: number;
    entries: SimulationAccountEntry[];
}

export interface SimulationCategoryEntry extends SimulationEntry {
    effect: PlannerSimulationCategory["effect"];
    /** Com sinal: gasto é negativo; receita e alívio são positivos. */
    amount: number;
    isOnReceipt: boolean;
}

export interface SimulationCategoryGroup {
    key: string;
    target: EntityOption | null;
    /** Soma dos efeitos, sem o que espera a confirmação do recebimento. */
    result: number;
    /** O que ainda entra quando o recebimento for confirmado, com sinal. */
    onReceipt: number;
    entries: SimulationCategoryEntry[];
}

/** O que cada escolhido muda na soma das carteiras; o acordo pago no cartão não a muda. */
export function walletEntries({ wallets, steps }: Pick<PlannerSimulation, "wallets" | "steps">): SimulationAccountEntry[] {
    return steps
        .map((step, index) => ({
            // Ciclo sem acordo não chega à simulação; a posição só completa o tipo.
            key: plannerCycleKey(step.cycle) ?? String(index),
            step,
            isForecast: true,
            isRecorded: isRecorded(step),
            change: step.walletsAfter - (index === 0 ? wallets.before : steps[index - 1].walletsAfter),
        }))
        .filter(({ change }) => change !== 0);
}

/** Pagar diminui a dívida, que é negativa. O acordo pago no cartão a aumenta, e receber diminui o que há a receber. */
const raisesBalance = (type: SimulationAccountGroup["type"], { cycle }: PlannerSimulationStep) =>
    type === "CREDIT" ? cycle.agreement.type === "CARD_INVOICE" : type === "PAYABLE";

/** Junta o efeito dos escolhidos por cartão, por pessoa e sentido e por categoria, na ordem em que aparecem. */
export function groupSimulation({
    balances,
    openWithPeople,
    categories,
    steps,
}: Pick<PlannerSimulation, "balances" | "openWithPeople" | "categories" | "steps">): {
    accounts: SimulationAccountGroup[];
    categories: SimulationCategoryGroup[];
} {
    const stepByKey = new Map(steps.map((step) => [plannerCycleKey(step.cycle), step]));
    const stepsOf = (cycles: CycleRef[]) =>
        cycles.flatMap((ref) => {
            const key = plannerCycleRefKey(ref);
            const step = stepByKey.get(key);
            return step ? [{ key, step }] : [];
        });

    const accountGroups = new Map<string, SimulationAccountGroup>();
    for (const { type, target, party, before, change, after, limit, cycles } of balances) {
        const owner = party ?? target;
        // O tipo na chave mantém separado o que se deve do que se tem a receber da mesma pessoa.
        const key = `${type}:${owner.id}`;
        const group = accountGroups.get(key);
        // O que se move é o pagamento ou o recebimento, que ainda não existe.
        const entries = stepsOf(cycles).map((entry) => ({
            ...entry,
            isForecast: true,
            isRecorded: isRecorded(entry.step),
            change: raisesBalance(type, entry.step) || entry.step.amount === 0 ? entry.step.amount : -entry.step.amount,
        }));
        accountGroups.set(key, {
            key,
            type,
            target: owner,
            before: (group?.before ?? 0) + before,
            change: (group?.change ?? 0) + change,
            after: (group?.after ?? 0) + after,
            limit,
            openToday: openWithPeople.find((person) => person.type === type && person.partyId === owner.id)?.open ?? 0,
            entries: [...(group?.entries ?? []), ...entries],
        });
    }

    const categoryGroups = new Map<string, SimulationCategoryGroup>();
    for (const { target, effect, timing, amount, cycles } of categories) {
        const key = `CATEGORY:${target?.id ?? "none"}`;
        const group = categoryGroups.get(key);
        const signed = (value: number) => (effect === "EXPENSE" && value !== 0 ? -value : value);
        const entries = stepsOf(cycles).map(({ key: entryKey, step }) => ({
            key: entryKey,
            step,
            effect,
            amount: signed(step.amount),
            isOnReceipt: timing === "ON_RECEIPT",
            // Com outra pessoa, a categoria só muda com o recebimento.
            isForecast: step.cycle.counterparty !== null || !isRecorded(step),
        }));
        categoryGroups.set(key, {
            key,
            target,
            result: (group?.result ?? 0) + (timing === "NOW" ? signed(amount) : 0),
            onReceipt: (group?.onReceipt ?? 0) + (timing === "ON_RECEIPT" ? signed(amount) : 0),
            entries: [...(group?.entries ?? []), ...entries],
        });
    }

    return { accounts: [...accountGroups.values()], categories: [...categoryGroups.values()] };
}

export const WALLETS_ROW_KEY = "wallets";
export const UNLISTED_ROW_KEY = "unlisted";

/** Linhas da simulação que têm extrato para abrir. */
export function simulationRowKeys(simulation: PlannerSimulation, isListed: (cycle: PlannerCycle) => boolean): Set<string> {
    const { accounts, categories } = groupSimulation(simulation);
    const keys = new Set([...accounts, ...categories].map(({ key }) => key));
    if (walletEntries(simulation).length > 0) keys.add(WALLETS_ROW_KEY);
    if (simulation.steps.some(({ cycle }) => !isListed(cycle))) keys.add(UNLISTED_ROW_KEY);
    return keys;
}
