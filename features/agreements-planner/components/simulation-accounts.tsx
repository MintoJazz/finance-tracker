import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import type { PlannerSimulation, PlannerSimulationCategory } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
    groupSimulation,
    type SimulationAccountGroup,
    type SimulationCategoryGroup,
    type SimulationEntry,
} from "./simulation-groups";

/** Tamanhos da lista de recorrências, na lateral do desktop, ou da lista dos ciclos escolhidos, na gaveta do mobile. */
type Layout = "sidebar" | "drawer";

const AWAITING_RECEIPT = "Aguarda confirmação";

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

/** "Gasto • Previsto • 31/12/2026". */
const entrySupport = ({ step, isForecast }: SimulationEntry, effect?: string, isOnReceipt = false) =>
    [
        effect,
        isOnReceipt ? AWAITING_RECEIPT : isForecast ? "Previsto" : "Lançado",
        step.cycle.dueDate && formatCivilDate(step.cycle.dueDate),
    ]
        .filter(Boolean)
        .join(" • ");

interface Props extends Pick<PlannerSimulation, "balances" | "categories" | "steps"> {
    /** Mostra cada conta antes e depois, ao abrir a linha. */
    showBalances: boolean;
    layout: Layout;
}

/**
 * Quanto os escolhidos mudam em cada cartão, pessoa e categoria.
 *
 * Linha × painel (DIR-UX-012); o painel é a própria linha aberta
 * - Meta: "Você paga", "Você recebe", o sentido da dívida do cartão ou "Resultado"
 * - Valor: a mudança; sinal pelo sentido, exceto no cartão
 * - Imagem/cor: sem imagem, para o nome caber; cor do valor pelo sentido
 * - Cabeçalho do grupo: cartão, pessoa ou categoria
 * - Só exceção: gasto que aguarda a confirmação do recebimento
 * - Só no painel: cobranças e lançamentos, efeito, previsto ou lançado, vencimento, saldo antes e depois e, no cartão, se o ciclo paga ou aumenta a dívida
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
            <h3 className="border-b border-border bg-muted/30 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                {label}
            </h3>
            <div className="divide-y divide-border">{children}</div>
        </section>
    );
}

interface AccountRowProps {
    group: SimulationAccountGroup;
    showBalances: boolean;
    layout: Layout;
}

function AccountRow({ group, showBalances, layout }: AccountRowProps) {
    const { type, target, before, change, after, entries } = group;
    const isCard = type === "CREDIT";
    const isReceivable = type === "RECEIVABLE";
    const format = isReceivable ? formatMoney : formatDebt;
    // Pagar diminui a dívida, mas tira dinheiro: na pessoa, o sinal é o do dinheiro.
    const signed = (value: number) => (isCard ? formatMoney(value) : <SignedMoney value={value} />);

    return (
        <Row name={target.name} label={type === "CREDIT" ? cardLabel(change) : ACCOUNT_LABELS[type]} value={signed(isCard ? Math.abs(change) : -change)} layout={layout}>
            {showBalances && (
                <Item
                    title={isReceivable ? "A receber hoje" : "Dívida hoje"}
                    value={format(before)}
                    support="Depois"
                    supportValue={format(after)}
                />
            )}
            {entries.map((entry) => (
                <Item
                    key={entry.key}
                    title={entry.step.cycle.title}
                    value={signed(isCard ? entry.step.amount : -entry.change)}
                    support={entrySupport(entry, isCard ? (entry.change < 0 ? "Aumenta a dívida" : "Paga a fatura") : undefined)}
                />
            ))}
        </Row>
    );
}

function CategoryRow({ group, layout }: { group: SimulationCategoryGroup; layout: Layout }) {
    const { target, result, entries } = group;

    return (
        <Row
            name={target?.name ?? "Sem categoria"}
            label={entries.some(({ isOnReceipt }) => isOnReceipt) ? AWAITING_RECEIPT : "Resultado"}
            value={<SignedMoney value={result} />}
            layout={layout}
        >
            {entries.map((entry) => (
                <Item
                    key={entry.key}
                    title={entry.step.cycle.title}
                    value={<SignedMoney value={entry.amount} />}
                    support={entrySupport(entry, EFFECT_LABELS[entry.effect], entry.isOnReceipt)}
                />
            ))}
        </Row>
    );
}

function SignedMoney({ value }: { value: number }) {
    return (
        <span className={cn(value > 0 && "text-emerald-500/90", value < 0 && "text-rose-500/90")}>
            {formatDifference(value === 0 ? 0 : value)}
        </span>
    );
}

interface RowProps {
    name: string;
    label: string;
    value: ReactNode;
    layout: Layout;
    children: ReactNode;
}

/** Linha que abre no lugar. O foco é o fundo da linha inteira, como nas outras listas. */
function Row({ name, label, value, layout, children }: RowProps) {
    const isSidebar = layout === "sidebar";

    return (
        <Collapsible>
            <CollapsibleTrigger className="group flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 py-2 text-left transition-colors outline-none hover:bg-muted/30 focus-visible:bg-muted/50">
                <span className="block min-w-0 flex-1">
                    <span className={cn("block truncate font-medium", isSidebar ? "text-sm" : "text-[12.5px]")} title={name}>
                        {name}
                    </span>
                    <span
                        className={cn("block truncate text-muted-foreground", isSidebar ? "text-xs" : "text-[11px]")}
                        title={label}
                    >
                        {label}
                    </span>
                </span>
                <span className="shrink-0 font-mono text-xs font-medium tabular-nums">{value}</span>
                <ChevronDown
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open:rotate-180"
                />
            </CollapsibleTrigger>
            <CollapsibleContent className="border-t border-border bg-muted/30">
                <ul className="divide-y divide-border">{children}</ul>
            </CollapsibleContent>
        </Collapsible>
    );
}

interface ItemProps {
    title: string;
    value: ReactNode;
    support: string;
    supportValue?: string;
}

/** Item da linha aberta: o fundo o separa dela, e o nome fica alinhado ao dela. */
function Item({ title, value, support, supportValue }: ItemProps) {
    return (
        <li className="px-3 py-2">
            <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[12.5px]" title={title}>
                    {title}
                </span>
                <span className="shrink-0 font-mono text-xs tabular-nums">{value}</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="min-w-0 flex-1 truncate" title={support}>
                    {support}
                </span>
                {supportValue && (
                    <span className="shrink-0 font-mono text-xs text-foreground tabular-nums">{supportValue}</span>
                )}
            </div>
        </li>
    );
}
