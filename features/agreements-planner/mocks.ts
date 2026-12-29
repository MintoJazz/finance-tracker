/**
 * Dados fictícios do planner, até a ligação com o banco.
 *
 * O que o mock finge, e a ligação precisa garantir:
 * - Acesso: a sessão é ignorada; não há checagem de permissão nem de espaço.
 * - Datas: tudo é relativo a hoje, para toda situação existir em qualquer dia. Há ciclos de cerca de
 *   três meses atrás até seis meses à frente; fora disso, o período é vazio.
 * - Ordem: ciclos por vencimento, depois título, acordo e início; recorrências por nome.
 * - Título e subtítulo: montados aqui por tipo de acordo; a busca usa o nome do acordo e a categoria.
 * - Valor esperado do vencido sem registro: vem em `amount`, com `remaining` zero. A agregação real
 *   devolve zero nos dois.
 * - Situação `WAIVED`: escrita à mão. O cálculo do banco ainda não a produz.
 * - Já filtrados, sem linha aqui: acordo e carteira arquivados, parcela no cartão (está na fatura),
 *   fatura sem compras, vencido sem registro anterior ao cadastro e recorrência terminada.
 * - Recorrência desligada: só os ciclos com lançamento aparecem.
 * - Horizonte de um mês: o cálculo real ainda não tem.
 * - Categoria, soma das carteiras e dívida do cartão na simulação: fixas.
 * - Cobranças: exemplos escritos à mão. Dependem de regras ainda pendentes de confirmação
 *   (`DIR-DOM-030` e `DIR-DOM-031`), e nenhuma tela grava cobrança. Todas já aceitas, com categoria.
 * - Ligar e desligar guarda a mudança só na memória do servidor, para todos, até ele reiniciar. Na
 *   ligação, a tela chama a action de `set-recurrence-active` (DIR-FE-028), e a função daqui sai.
 */
import { addMonths, addYears, endOfMonth, format, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import type { CycleAgreementType, CycleDirection } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import type { RecurrenceFrequency, RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { addCivilDays, civilToLocalNoon, toCivilString } from "@/lib/civil-date";
import { formatCivilDate } from "@/lib/formatters";
import type { EntityOption } from "@/types/entity.types";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import { PLANNER_GROUP_BY_STATUS } from "./schemas/planner-group.schema";
import type { PlannerFilters, PlannerPeriod } from "./schemas/planner-search-params.schema";
import { plannerCycleRefKey, type PlannerCycleRef, type PlannerSimulationInput } from "./schemas/planner-simulation.schema";
import type {
    PlannerClaim,
    PlannerCycle,
    PlannerCycles,
    PlannerRecurrence,
    PlannerSimulation,
    PlannerSimulationAccountBalance,
    PlannerSimulationBalance,
    PlannerSimulationCategory,
    PlannerTotals,
} from "./types";

type RecordedStatus = Exclude<CycleStatus, "PROJECTED" | "UNRECORDED" | "SETTLED">;

interface AgreementSeed {
    type: CycleAgreementType;
    id: number;
    name: string;
    icon: string | null;
    color: string | null;
    category: EntityOption | null;
    direction: CycleDirection;
    amount: number;
    frequency: RecurrenceFrequency | "ONCE";
    /** Dias entre hoje e o vencimento do ciclo 0, ou o último dia deste mês, que nunca está vencido. */
    dueIn: number | "MONTH_END";
    /** Primeiro e último ciclo, contados a partir do ciclo 0. */
    cycles: [first: number, last: number];
    /** Ciclos com lançamento; os demais saem do calendário. */
    recorded?: Record<number, { status: RecordedStatus; paid?: number; amount?: number }>;
    /** Só recorrência: o interruptor gravado. */
    isEnabled?: boolean;
    /** Só parcelamento: número da parcela do primeiro ciclo e total de parcelas. */
    parcels?: { first: number; total: number };
    /** Só cartão: saldo de hoje, negativo na dívida. Cobre as faturas em aberto e as parcelas que ainda vão entrar. */
    cardBalance?: number;
    /** Só cobrança: a outra pessoa e como o recebimento é gravado. */
    claim?: PlannerClaim;
}

const category = (id: number, name: string, icon: string, color: string): EntityOption => ({ id, name, icon, color });

const HOME = category(901, "Moradia", "House", "#2563EB");
const INCOME = category(902, "Salário", "Banknote", "#16A34A");
const HEALTH = category(903, "Saúde", "HeartPulse", "#DC2626");
const LEISURE = category(904, "Lazer", "Tv", "#9333EA");
const ELECTRONICS = category(905, "Eletrônicos", "Laptop", "#0891B2");
const TRANSPORT = category(906, "Transporte", "Car", "#EA580C");
const GROCERIES = category(907, "Mercado", "ShoppingCart", "#65A30D");
const EVENTS = category(908, "Eventos", "Ticket", "#DB2777");

const claim = (id: number, name: string, mode: PlannerClaim["mode"]): PlannerClaim => ({
    party: { id, name, icon: null, color: null },
    mode,
});

/** 100 caracteres, o limite do cadastro. */
const LONG_NAME = "Plano de saúde familiar com cobertura nacional, odontologia e reembolso de consultas e exames particulares".slice(0, 100);

const WALLETS_TOTAL = 412_000;
const ARCHIVED_RECURRENCE_ID = 199;

const SEEDS: AgreementSeed[] = [
    {
        type: "RECURRENCE", id: 101, name: "Aluguel", icon: HOME.icon, color: HOME.color, category: HOME,
        direction: "DEBIT", amount: 150_000, frequency: "MONTHLY", dueIn: -4, cycles: [-2, 6], isEnabled: true,
        // Atrasado e pago em parte.
        recorded: { [-2]: { status: "PAID" }, [-1]: { status: "PAID" }, 0: { status: "OVERDUE", paid: 50_000 } },
    },
    {
        type: "RECURRENCE", id: 102, name: "Salário", icon: INCOME.icon, color: INCOME.color, category: INCOME,
        direction: "CREDIT", amount: 720_000, frequency: "MONTHLY", dueIn: 6, cycles: [-2, 6], isEnabled: true,
        recorded: { [-2]: { status: "PAID" }, [-1]: { status: "PAID" } },
    },
    {
        // Semanal: o mesmo título várias vezes no período.
        type: "RECURRENCE", id: 103, name: "Diarista", icon: HOME.icon, color: HOME.color, category: HOME,
        direction: "DEBIT", amount: 18_000, frequency: "WEEKLY", dueIn: 2, cycles: [-4, 12], isEnabled: true,
        recorded: { [-4]: { status: "PAID" }, [-3]: { status: "PAID" }, [-2]: { status: "WAIVED" } },
    },
    {
        // Desligada: continua só com o ciclo lançado.
        type: "RECURRENCE", id: 104, name: "Streaming", icon: LEISURE.icon, color: LEISURE.color, category: LEISURE,
        direction: "DEBIT", amount: 5_590, frequency: "MONTHLY", dueIn: -8, cycles: [-2, 6], isEnabled: false,
        recorded: { 0: { status: "OVERDUE" } },
    },
    {
        type: "RECURRENCE", id: 105, name: LONG_NAME, icon: HEALTH.icon, color: HEALTH.color, category: HEALTH,
        direction: "DEBIT", amount: 1_234_567, frequency: "MONTHLY", dueIn: 10, cycles: [0, 6], isEnabled: true,
        recorded: { 0: { status: "PARTIAL", paid: 234_567 } },
    },
    {
        // Sem categoria e com valor zero, inclusive no vencido sem registro.
        type: "RECURRENCE", id: 106, name: "Doação", icon: null, color: null, category: null,
        direction: "DEBIT", amount: 0, frequency: "MONTHLY", dueIn: -2, cycles: [0, 3], isEnabled: true,
    },
    {
        // Ainda não começou: ligada, mas com `isActive` calculado falso.
        type: "RECURRENCE", id: 107, name: "Seguro do carro", icon: TRANSPORT.icon, color: TRANSPORT.color, category: TRANSPORT,
        direction: "DEBIT", amount: 248_000, frequency: "YEARLY", dueIn: 75, cycles: [0, 0], isEnabled: true,
    },
    {
        // Reativada: os vencimentos do tempo desligado voltam como não registrados.
        type: "RECURRENCE", id: 108, name: "Academia", icon: HEALTH.icon, color: HEALTH.color, category: HEALTH,
        direction: "DEBIT", amount: 9_990, frequency: "MONTHLY", dueIn: -6, cycles: [-2, 6], isEnabled: true,
        recorded: { [-2]: { status: "PAID" } },
    },
    {
        type: "RECURRENCE", id: 109, name: "Aluguel da garagem", icon: HOME.icon, color: HOME.color, category: HOME,
        direction: "CREDIT", amount: 30_000, frequency: "MONTHLY", dueIn: -3, cycles: [0, 6], isEnabled: true,
    },
    {
        type: "INSTALLMENT", id: 201, name: "Notebook", icon: ELECTRONICS.icon, color: ELECTRONICS.color, category: ELECTRONICS,
        direction: "DEBIT", amount: 45_000, frequency: "MONTHLY", dueIn: 4, cycles: [-2, 5], parcels: { first: 1, total: 8 },
        recorded: Object.fromEntries([-2, -1, 0, 1, 2, 3, 4, 5].map((n) => [n, { status: n < 0 ? "PAID" : "PENDING" }])),
    },
    {
        type: "INSTALLMENT", id: 202, name: LONG_NAME, icon: ELECTRONICS.icon, color: ELECTRONICS.color, category: ELECTRONICS,
        direction: "DEBIT", amount: 99_990, frequency: "MONTHLY", dueIn: -5, cycles: [0, 0], parcels: { first: 10, total: 10 },
        recorded: { 0: { status: "OVERDUE" } },
    },
    {
        type: "ONE_TIME", id: 301, name: "Conserto do carro", icon: TRANSPORT.icon, color: TRANSPORT.color, category: TRANSPORT,
        direction: "DEBIT", amount: 86_000, frequency: "ONCE", dueIn: 4, cycles: [0, 0],
        recorded: { 0: { status: "PENDING" } },
    },
    {
        type: "ONE_TIME", id: 302, name: "Venda da bicicleta", icon: LEISURE.icon, color: LEISURE.color, category: LEISURE,
        direction: "CREDIT", amount: 120_000, frequency: "ONCE", dueIn: 4, cycles: [0, 0],
        recorded: { 0: { status: "PENDING" } },
    },
    {
        type: "ONE_TIME", id: 303, name: "Jantar da turma", icon: LEISURE.icon, color: LEISURE.color, category: LEISURE,
        direction: "DEBIT", amount: 32_000, frequency: "ONCE", dueIn: -1, cycles: [0, 0],
        recorded: { 0: { status: "TRANSFERRED" } },
    },
    {
        // Cobrança a pagar: o gasto só entra na categoria quando Marina confirmar.
        type: "ONE_TIME", id: 311, name: "Presente em grupo", icon: LEISURE.icon, color: LEISURE.color, category: LEISURE,
        direction: "DEBIT", amount: 9_000, frequency: "ONCE", dueIn: "MONTH_END", cycles: [0, 0],
        claim: claim(801, "Marina", "MANUAL"),
        recorded: { 0: { status: "PENDING" } },
    },
    {
        // Cobrança a receber: alivia a categoria da compra, sem virar receita.
        type: "ONE_TIME", id: 312, name: "Compras divididas", icon: GROCERIES.icon, color: GROCERIES.color, category: GROCERIES,
        direction: "CREDIT", amount: 6_400, frequency: "ONCE", dueIn: "MONTH_END", cycles: [0, 0],
        claim: claim(802, "Tiago", "MANUAL"),
        recorded: { 0: { status: "PENDING" } },
    },
    {
        // Repasse: este e o próximo, juntos, zeram a categoria de passagem.
        type: "ONE_TIME", id: 313, name: "Ingressos do festival", icon: EVENTS.icon, color: EVENTS.color, category: EVENTS,
        direction: "DEBIT", amount: 24_000, frequency: "ONCE", dueIn: "MONTH_END", cycles: [0, 0],
        claim: claim(803, "Rafael", "AUTO"),
        recorded: { 0: { status: "PENDING" } },
    },
    {
        type: "ONE_TIME", id: 314, name: "Repasse dos ingressos", icon: EVENTS.icon, color: EVENTS.color, category: EVENTS,
        direction: "CREDIT", amount: 24_000, frequency: "ONCE", dueIn: "MONTH_END", cycles: [0, 0],
        claim: claim(804, "Beatriz", "AUTO"),
        recorded: { 0: { status: "PENDING" } },
    },
    {
        // Fatura não tem categoria. Só aparece quando há compras.
        type: "CARD_INVOICE", id: 401, name: "Nubank", icon: null, color: null, category: null,
        direction: "DEBIT", amount: 238_045, frequency: "MONTHLY", dueIn: 8, cycles: [-2, 1],
        cardBalance: -351_200,
        recorded: {
            [-2]: { status: "PAID", amount: 198_310 },
            [-1]: { status: "PAID", amount: 205_700 },
            0: { status: "PENDING" },
            1: { status: "PENDING", amount: 64_900 },
        },
    },
    {
        // Segundo cartão: fatura atrasada e paga em parte, e outra a vencer.
        type: "CARD_INVOICE", id: 402, name: "Inter", icon: null, color: null, category: null,
        direction: "DEBIT", amount: 91_250, frequency: "MONTHLY", dueIn: -3, cycles: [-1, 1],
        cardBalance: -128_400,
        recorded: {
            [-1]: { status: "PAID", amount: 74_600 },
            0: { status: "OVERDUE", paid: 30_000 },
            1: { status: "PENDING", amount: 42_300 },
        },
    },
];

/** Interruptores mexidos na tela. No `globalThis`, para resistir ao recarregamento do código em desenvolvimento. */
const memory = globalThis as typeof globalThis & { __plannerMockEnabled?: Map<number, boolean> };
const enabledById = (memory.__plannerMockEnabled ??= new Map());

const isSeedEnabled = (seed: AgreementSeed) => enabledById.get(seed.id) ?? seed.isEnabled ?? true;

const byText = (a: string, b: string) => a.localeCompare(b, "pt-BR");
const sum = <T,>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0);

const toBalance = (before: number, change: number): PlannerSimulationBalance => ({
    before,
    change,
    after: before + change,
});

function shiftDue(seed: AgreementSeed, n: number, today: string): string {
    const base =
        seed.dueIn === "MONTH_END"
            ? toCivilString(endOfMonth(civilToLocalNoon(today)))
            : addCivilDays(today, seed.dueIn);
    if (seed.frequency === "WEEKLY") return addCivilDays(base, n * 7);
    if (seed.frequency === "YEARLY") return toCivilString(addYears(civilToLocalNoon(base), n));
    return toCivilString(addMonths(civilToLocalNoon(base), n));
}

function toCycle(seed: AgreementSeed, n: number, today: string): PlannerCycle | null {
    const dueDate = shiftDue(seed, n, today);
    const from = addCivilDays(shiftDue(seed, n - 1, today), 1);
    const recorded = seed.recorded?.[n];
    if (!recorded && seed.type === "RECURRENCE" && !isSeedEnabled(seed)) return null;

    const status: CycleStatus =
        recorded?.status ?? (dueDate < today ? "UNRECORDED" : from > today ? "PROJECTED" : "OPEN");
    const amount = status === "WAIVED" ? 0 : (recorded?.amount ?? seed.amount);
    const paid = status === "PAID" ? amount : (recorded?.paid ?? 0);
    const isTransferred = status === "TRANSFERRED";

    return {
        from,
        to: dueDate,
        dueDate,
        title: seed.parcels
            ? `${seed.name} · ${seed.parcels.first + n - seed.cycles[0]} de ${seed.parcels.total}`
            : seed.name,
        subtitle:
            seed.type === "CARD_INVOICE"
                ? `Fatura de ${format(civilToLocalNoon(dueDate), "MMMM", { locale: ptBR })}`
                : (seed.category?.name ?? null),
        agreement: { type: seed.type, target: { id: seed.id, name: seed.name, icon: seed.icon, color: seed.color } },
        direction: seed.direction,
        status,
        amount,
        paid,
        transferred: isTransferred ? amount : null,
        remaining: isTransferred || status === "UNRECORDED" ? 0 : amount - paid,
        links: [],
        claim: seed.claim ?? null,
    };
}

function allCycles(today: string): PlannerCycle[] {
    return SEEDS.flatMap((seed) => {
        const [first, last] = seed.cycles;
        return Array.from({ length: last - first + 1 }, (_, index) => toCycle(seed, first + index, today));
    })
        .filter((cycle) => cycle !== null)
        .sort(
            (a, b) =>
                byText(a.dueDate ?? "", b.dueDate ?? "") ||
                byText(a.title, b.title) ||
                a.agreement.target.id - b.agreement.target.id ||
                byText(a.from, b.from),
        );
}

function resolvePeriod({ offset, from, to }: PlannerPeriod): { from: string; to: string; horizon: MacroHorizonInfo } {
    const isCustom = from !== undefined && to !== undefined;
    const month = addMonths(startOfMonth(new Date()), offset);
    const start = isCustom ? from : toCivilString(month);
    const end = isCustom ? to : toCivilString(endOfMonth(month));
    const monthLabel = format(month, "MMMM yyyy", { locale: ptBR });

    return {
        from: start,
        to: end,
        horizon: {
            label: isCustom
                ? `${formatCivilDate(start)} – ${formatCivilDate(end)}`
                : monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
            offset: isCustom ? 0 : offset,
            canPrev: true,
            canNext: true,
            prevOffset: isCustom ? -1 : offset - 1,
            nextOffset: isCustom ? 1 : offset + 1,
            hasPagination: true,
            ...(isCustom && { from: start, to: end, isCustom }),
        },
    };
}

function cyclesInPeriod(period: PlannerPeriod): { cycles: PlannerCycle[]; horizon: MacroHorizonInfo } {
    const { from, to, horizon } = resolvePeriod(period);
    const cycles = allCycles(toCivilString(new Date())).filter(
        ({ dueDate }) => dueDate !== null && dueDate >= from && dueDate <= to,
    );
    return { cycles, horizon };
}

const findSeed = ({ type, target }: PlannerCycle["agreement"]) =>
    SEEDS.find((seed) => seed.type === type && seed.id === target.id);

const refOf = ({ agreement, from }: PlannerCycle): PlannerCycleRef => ({
    type: agreement.type,
    id: agreement.target.id,
    from,
});

const keyOf = (cycle: PlannerCycle) => plannerCycleRefKey(refOf(cycle));

export async function listPlannerCycles(_session: Session, filters: PlannerFilters): Promise<Result<PlannerCycles>> {
    const { cycles, horizon } = cyclesInPeriod(filters);
    const q = filters.q?.toLocaleLowerCase("pt-BR");

    return success({
        horizon,
        unfilteredTotal: cycles.length,
        cycles: cycles.filter((cycle) => {
            const names = [cycle.agreement.target.name, findSeed(cycle.agreement)?.category?.name ?? ""];
            return (
                (!q || names.some((name) => name.toLocaleLowerCase("pt-BR").includes(q))) &&
                (!filters.type || cycle.agreement.type === filters.type) &&
                (!filters.direction || cycle.direction === filters.direction) &&
                (!filters.group || PLANNER_GROUP_BY_STATUS[cycle.status] === filters.group)
            );
        }),
    });
}

export async function getPlannerTotals(_session: Session, period: PlannerPeriod): Promise<Result<PlannerTotals>> {
    const { cycles } = cyclesInPeriod(period);
    const debits = cycles.filter(({ direction }) => direction === "DEBIT");
    const credits = cycles.filter(({ direction }) => direction === "CREDIT");
    const expected = (cycle: PlannerCycle) => (cycle.status === "UNRECORDED" ? cycle.amount : 0);

    return success({
        toPay: sum(debits, ({ remaining }) => remaining),
        toReceive: sum(credits, ({ remaining }) => remaining),
        paid: sum(debits, ({ paid }) => paid ?? 0),
        received: sum(credits, ({ paid }) => paid ?? 0),
        projectedCount: cycles.filter(({ status }) => status === "PROJECTED").length,
        unrecorded: {
            count: cycles.filter(({ status }) => status === "UNRECORDED").length,
            toPay: sum(debits, expected),
            toReceive: sum(credits, expected),
        },
    });
}

export const listPlannerRecurrences: (session: Session) => Promise<Result<PlannerRecurrence[]>> = async () => {
    const today = toCivilString(new Date());

    const recurrences = SEEDS.flatMap((seed): PlannerRecurrence[] => {
        if (seed.type !== "RECURRENCE" || seed.frequency === "ONCE") return [];

        const cycles = Array.from({ length: seed.cycles[1] - seed.cycles[0] + 1 }, (_, i) => seed.cycles[0] + i);
        const startsAt = addCivilDays(shiftDue(seed, seed.cycles[0] - 1, today), 1);
        const due = civilToLocalNoon(shiftDue(seed, 0, today));
        const isEnabled = isSeedEnabled(seed);
        // A anual do mock começa no próprio vencimento, no futuro.
        const hasStarted = seed.frequency !== "YEARLY" && startsAt <= today;
        const isActive = isEnabled && hasStarted;
        const isOverdue = Object.values(seed.recorded ?? {}).some(({ status }) => status === "OVERDUE");

        return [
            {
                isEnabled,
                recurrence: {
                    id: seed.id,
                    name: seed.name,
                    icon: seed.icon,
                    color: seed.color,
                    direction: seed.direction,
                    frequency: seed.frequency,
                    interval: 1,
                    dueDay: seed.frequency === "WEEKLY" ? due.getDay() : due.getDate(),
                    dueMonth: seed.frequency === "YEARLY" ? due.getMonth() + 1 : null,
                    currentAmount: seed.amount,
                    nextDueDate: isActive
                        ? (cycles.map((n) => shiftDue(seed, n, today)).find((date) => date >= today) ?? null)
                        : null,
                    isActive,
                    isOverdue,
                    isArchived: false,
                    status: !isActive ? "INACTIVE" : isOverdue ? "OVERDUE" : "ACTIVE",
                    category: seed.category && { ...seed.category, parentId: 900, parentName: "Geral" },
                    startsAt: hasStarted ? startsAt : toCivilString(due),
                    endsAt: null,
                },
            },
        ];
    });

    return success(recurrences.sort((a, b) => byText(a.recurrence.name, b.recurrence.name)));
};

export async function setRecurrenceActive(
    _session: Session,
    { id, isActive }: { id: number; isActive: boolean },
): Promise<Result<RecurrenceRef & { isActive: boolean }>> {
    if (id === ARCHIVED_RECURRENCE_ID) return failure("Não é possível alterar uma recorrência arquivada.");
    const seed = SEEDS.find((item) => item.type === "RECURRENCE" && item.id === id);
    if (!seed) return failure("Recorrência não encontrada.");
    enabledById.set(id, isActive);
    return success({ id, name: seed.name, isActive });
}

export async function getPlannerSimulation(
    _session: Session,
    input: PlannerSimulationInput,
): Promise<Result<PlannerSimulation>> {
    const chosen = new Set(input.cycles.map(plannerCycleRefKey));
    const cycles = allCycles(toCivilString(new Date())).filter(
        (cycle) => chosen.has(keyOf(cycle)) && PLANNER_GROUP_BY_STATUS[cycle.status] !== "DONE",
    );

    let walletsAfter = WALLETS_TOTAL;
    const steps = cycles.map((cycle) => {
        const amount = cycle.status === "UNRECORDED" ? cycle.amount : cycle.remaining;
        walletsAfter += cycle.direction === "CREDIT" ? amount : -amount;
        return { cycle, amount, walletsAfter };
    });

    const balances = new Map<string, PlannerSimulationAccountBalance>();
    const categories = new Map<string, PlannerSimulationCategory>();
    for (const { cycle, amount } of steps) {
        const { agreement, claim, direction } = cycle;
        const seed = findSeed(agreement);
        const isInvoice = agreement.type === "CARD_INVOICE";
        const isDebit = direction === "DEBIT";

        if (isInvoice || claim) {
            const type = isInvoice ? "CREDIT" : isDebit ? "PAYABLE" : "RECEIVABLE";
            const key = `${type}:${agreement.target.id}`;
            const current = balances.get(key);
            const claimBalance = isDebit ? -cycle.remaining : cycle.remaining;
            const before = current?.before ?? (isInvoice ? (seed?.cardBalance ?? 0) : claimBalance);
            // Pagar diminui a dívida, que é negativa; receber diminui o que há a receber.
            const change = (current?.change ?? 0) + (isDebit ? amount : -amount);
            balances.set(key, {
                type,
                target: agreement.target,
                party: claim?.party ?? null,
                ...toBalance(before, change),
                cycles: [...(current?.cycles ?? []), refOf(cycle)],
            });
        }
        // As compras da fatura já contaram nas categorias.
        if (isInvoice) continue;

        const target = seed?.category ?? null;
        const effect = isDebit ? "EXPENSE" : claim ? "RELIEF" : "INCOME";
        const timing = isDebit && claim?.mode === "MANUAL" ? "ON_RECEIPT" : "NOW";
        const key = `${target?.id ?? "none"}:${effect}:${timing}`;
        const current = categories.get(key);
        categories.set(key, {
            target,
            effect,
            timing,
            amount: (current?.amount ?? 0) + amount,
            cycles: [...(current?.cycles ?? []), refOf(cycle)],
        });
    }
    const categoryOrder = [...new Set([...categories.values()].map(({ target }) => target?.id))];

    const totalOf = (direction: CycleDirection) =>
        sum(steps.filter(({ cycle }) => cycle.direction === direction), ({ amount }) => amount);

    const toPay = totalOf("DEBIT");
    const toReceive = totalOf("CREDIT");

    return success({
        toPay,
        toReceive,
        wallets: toBalance(WALLETS_TOTAL, toReceive - toPay),
        steps,
        balances: [...balances.values()],
        categories: [...categories.values()].sort(
            (a, b) => categoryOrder.indexOf(a.target?.id) - categoryOrder.indexOf(b.target?.id),
        ),
    });
}
