import type { ReactNode } from "react";
import { CardHeader } from "@/components/ui/card";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import type { PlannerSimulation, PlannerSimulationCategory } from "@/features/agreements-planner/types";
import { formatMoney } from "@/lib/formatters";
import {
    groupSimulation,
    type SimulationAccountGroup,
    type SimulationCategoryGroup,
} from "./simulation-groups";
import {
    AWAITING_RECEIPT,
    entrySupport,
    SignedMoney,
    SimulationItem,
    SimulationRow,
    type SimulationLayout,
} from "./simulation-row";

const ACCOUNT_LABELS: Record<Exclude<SimulationAccountGroup["type"], "CREDIT">, string> = {
    PAYABLE: "Você paga",
    RECEIVABLE: "Você recebe",
};

const cardLabel = (change: number) =>
    change === 0 ? "A dívida não muda" : change > 0 ? "A dívida diminui" : "A dívida aumenta";

const EFFECT_LABELS: Record<PlannerSimulationCategory["effect"], string> = {
    EXPENSE: "Gasto",
    INCOME: "Receita",
    RELIEF: "Reembolso",
};

/** A dívida é negativa no contrato; o nome já diz o que ela é, então aparece sem o sinal. */
const formatDebt = (balance: number) => formatMoney(balance === 0 ? 0 : -balance);

interface Props extends Pick<PlannerSimulation, "balances" | "categories" | "steps"> {
    /** Mostra cada conta antes e depois: na própria linha, na lateral, ou ao abri-la, na gaveta. */
    showBalances: boolean;
    layout: SimulationLayout;
}

/**
 * Quanto os escolhidos mudam em cada cartão, pessoa e categoria.
 *
 * Linha × painel (DIR-UX-012); o painel é a própria linha aberta
 * - Meta: na lateral com os saldos, o de hoje; senão, "Você paga", "Você recebe", o sentido da dívida do cartão ou "Resultado"
 * - Valor: a mudança; sinal pelo sentido, exceto no cartão. Na lateral com os saldos, o de depois, com a mudança abaixo
 * - Imagem/cor: sem imagem, para o nome caber; cor do valor pelo sentido
 * - Cabeçalho do grupo: cartão, pessoa ou categoria
 * - Só exceção: gasto que aguarda a confirmação do recebimento
 * - Só no painel: cobranças e lançamentos, efeito, previsto ou lançado, vencimento, saldo antes e depois (na gaveta) e, no cartão, se o ciclo paga ou aumenta a dívida
 */
export function SimulationAccounts({ showBalances, layout, ...simulation }: Props) {
    const { accounts, categories } = groupSimulation(simulation);
    const isCard = ({ type }: SimulationAccountGroup) => type === "CREDIT";
    const people = accounts.filter((group) => !isCard(group));

    const accountRow = (group: SimulationAccountGroup) => (
        <AccountRow key={group.key} group={group} showBalances={showBalances} layout={layout} />
    );

    return (
        <>
            <GroupSection label="Cartões">{accounts.filter(isCard).map(accountRow)}</GroupSection>
            <GroupSection label="Pessoas">{people.map(accountRow)}</GroupSection>
            <GroupSection label="Categorias">
                {categories.map((group) => (
                    <CategoryRow key={group.key} group={group} layout={layout} />
                ))}
            </GroupSection>
        </>
    );
}

function GroupSection({ label, children }: { label: string; children: ReactNode[] }) {
    if (children.length === 0) return null;

    return (
        <section aria-label={label} className="border-b border-border last:border-b-0">
            <CardHeader className="px-(--row-px,0.75rem)">
                <h3 className="text-xs font-medium text-muted-foreground">{label}</h3>
            </CardHeader>
            <div className="divide-y divide-border">{children}</div>
        </section>
    );
}

interface AccountRowProps {
    group: SimulationAccountGroup;
    showBalances: boolean;
    layout: SimulationLayout;
}

function AccountRow({ group, showBalances, layout }: AccountRowProps) {
    const { type, target, before, change, after, entries } = group;
    const isCard = type === "CREDIT";
    const isReceivable = type === "RECEIVABLE";
    const format = isReceivable ? formatMoney : formatDebt;
    const balanceLabel = isReceivable ? "A receber hoje" : "Dívida hoje";
    const isBalanceRow = showBalances && layout === "sidebar";

    // Ao lado do saldo, o sinal é o da mudança nele: a dívida, mostrada sem sinal, cai quando é paga.
    const balanceChange = (value: number) => formatDifference(isReceivable || value === 0 ? value : -value);
    // Sem o saldo, pagar diminui a dívida, mas tira dinheiro: na pessoa, o sinal é o do dinheiro.
    const signed = (value: number) => (isCard ? formatMoney(value) : <SignedMoney value={value} />);

    return (
        <SimulationRow
            name={target.name}
            label={
                isBalanceRow
                    ? `${balanceLabel} ${format(before)}`
                    : type === "CREDIT"
                      ? cardLabel(change)
                      : ACCOUNT_LABELS[type]
            }
            value={isBalanceRow ? format(after) : signed(isCard ? Math.abs(change) : -change)}
            valueSupport={isBalanceRow ? balanceChange(change) : undefined}
            layout={layout}
        >
            {showBalances && !isBalanceRow && (
                <SimulationItem
                    title={balanceLabel}
                    value={format(before)}
                    support="Depois"
                    supportValue={format(after)}
                />
            )}
            {entries.map((entry) => (
                <SimulationItem
                    key={entry.key}
                    title={entry.step.cycle.title}
                    value={isBalanceRow ? balanceChange(entry.change) : signed(isCard ? entry.step.amount : -entry.change)}
                    support={entrySupport(entry, isCard ? (entry.change < 0 ? "Aumenta a dívida" : "Paga a fatura") : undefined)}
                />
            ))}
        </SimulationRow>
    );
}

function CategoryRow({ group, layout }: { group: SimulationCategoryGroup; layout: SimulationLayout }) {
    const { target, result, entries } = group;

    return (
        <SimulationRow
            name={target?.name ?? "Sem categoria"}
            label={entries.some(({ isOnReceipt }) => isOnReceipt) ? AWAITING_RECEIPT : "Resultado"}
            value={<SignedMoney value={result} />}
            layout={layout}
        >
            {entries.map((entry) => (
                <SimulationItem
                    key={entry.key}
                    title={entry.step.cycle.title}
                    value={<SignedMoney value={entry.amount} />}
                    support={entrySupport(entry, EFFECT_LABELS[entry.effect], entry.isOnReceipt)}
                />
            ))}
        </SimulationRow>
    );
}
