import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { claimModeLabel } from "@/features/agreements-planner/components/claim-labels";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import type { PlannerSimulation, PlannerSimulationCategory } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
    groupSimulation,
    type SimulationAccountGroup,
    type SimulationCategoryEntry,
    type SimulationCategoryGroup,
    type SimulationEntry,
} from "./simulation-groups";

const triggerClassName =
    "group flex w-full cursor-pointer items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50";
const chevronClassName =
    "size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open:rotate-180";

function forecastLabel(entries: SimulationEntry[]): string {
    const forecast = entries.filter(({ isForecast }) => isForecast).length;
    if (forecast === 0) return "já lançado";
    return forecast === entries.length ? "previsto" : `${forecast} de ${entries.length} previstos`;
}

/** "Você paga • Ingressos do festival"; com várias cobranças, a quantidade. */
function personKind({ type, entries }: SimulationAccountGroup): string {
    const what = entries.length === 1 ? entries[0].step.cycle.title : `${entries.length} cobranças`;
    return `${type === "PAYABLE" ? "Você paga" : "Você recebe"} • ${what}`;
}

/** A dívida é negativa no contrato; o nome já diz o que ela é, então aparece sem o sinal. */
const formatDebt = (balance: number) => formatMoney(balance === 0 ? 0 : -balance);

const balanceLines = ({ type, before, after }: SimulationAccountGroup) =>
    type === "RECEIVABLE"
        ? [`A receber hoje ${formatMoney(before)}`, `Depois ${formatMoney(after)}`]
        : [`Dívida hoje ${formatDebt(before)}`, `Depois ${formatDebt(after)}`];

const EFFECT_LABELS: Record<PlannerSimulationCategory["effect"], string> = {
    EXPENSE: "Gasto",
    INCOME: "Receita",
    RELIEF: "Reembolso, alivia o gasto",
};

/** O efeito da categoria ou, com mais de um, quanto há de cada: "Gasto R$ 240,00 • Reembolso R$ 240,00". */
function categoryKind({ entries }: SimulationCategoryGroup): string {
    const now = entries.filter(({ isOnReceipt }) => !isOnReceipt);
    const effects = [...new Set(now.map(({ effect }) => effect))];
    if (effects.length === 0) return "Ainda sem efeito";
    if (effects.length === 1) return `${EFFECT_LABELS[effects[0]]} • ${forecastLabel(now)}`;

    const amounts = effects.map((effect) => {
        const total = now.reduce((sum, entry) => sum + (entry.effect === effect ? Math.abs(entry.amount) : 0), 0);
        return `${effect === "RELIEF" ? "Reembolso" : EFFECT_LABELS[effect]} ${formatMoney(total)}`;
    });
    return [...amounts, forecastLabel(now)].join(" • ");
}

const receiptLines = ({ onReceipt }: SimulationCategoryGroup) =>
    onReceipt === 0
        ? []
        : [`Gasto de ${formatMoney(Math.abs(onReceipt))} só entra quando o recebimento for confirmado`];

interface Props extends Pick<PlannerSimulation, "balances" | "categories" | "steps"> {
    /** Mostra cada conta antes e depois. */
    showBalances: boolean;
}

/** Quanto os escolhidos mudam em cada cartão, pessoa e categoria, com o que já foi lançado e o que é previsto. */
export function SimulationAccounts({ showBalances, ...simulation }: Props) {
    const { accounts, categories } = groupSimulation(simulation);
    const cards = accounts.filter(({ type }) => type === "CREDIT");
    const people = accounts.filter(({ type }) => type !== "CREDIT");

    return (
        <>
            {cards.length > 0 && (
                <GroupSection label="Cartões">
                    {cards.map((group) => (
                        <GroupRow
                            key={group.key}
                            name={group.target.name}
                            kind={`A dívida diminui • ${forecastLabel(group.entries)}`}
                            lines={showBalances ? balanceLines(group) : []}
                            value={formatMoney(group.change)}
                        >
                            {group.entries.map((entry) => (
                                <EntryItem key={entry.key} entry={entry} value={formatMoney(entry.step.amount)} />
                            ))}
                        </GroupRow>
                    ))}
                </GroupSection>
            )}
            {people.length > 0 && (
                <GroupSection label="Pessoas">
                    {people.map((group) => (
                        <GroupRow
                            key={group.key}
                            name={group.target.name}
                            kind={personKind(group)}
                            lines={showBalances ? balanceLines(group) : []}
                            // Pagar diminui a dívida, mas tira dinheiro: o sinal é o do dinheiro.
                            value={<SignedMoney value={-group.change} />}
                        >
                            {group.entries.map((entry) => (
                                <PersonEntryItem key={entry.key} entry={entry} />
                            ))}
                        </GroupRow>
                    ))}
                </GroupSection>
            )}
            {categories.length > 0 && (
                <GroupSection label="Categorias">
                    {categories.map((group) => (
                        <GroupRow
                            key={group.key}
                            name={group.target?.name ?? "Sem categoria"}
                            kind={categoryKind(group)}
                            lines={receiptLines(group)}
                            value={<SignedMoney value={group.result} />}
                        >
                            {group.entries.map((entry) => (
                                <CategoryEntryItem key={entry.key} entry={entry} />
                            ))}
                        </GroupRow>
                    ))}
                </GroupSection>
            )}
        </>
    );
}

function GroupSection({ label, children }: { label: string; children: ReactNode }) {
    return (
        <section aria-label={label} className="border-b border-border last:border-b-0">
            <h3 className="px-3 pt-2.5 text-[11px] text-muted-foreground">{label}</h3>
            {children}
        </section>
    );
}

function PersonEntryItem({ entry }: { entry: SimulationEntry }) {
    const { cycle, amount } = entry.step;
    return (
        <EntryItem
            entry={entry}
            note={cycle.claim && claimModeLabel(cycle.claim, cycle.direction)}
            value={<SignedMoney value={cycle.direction === "DEBIT" ? -amount : amount} />}
        />
    );
}

function CategoryEntryItem({ entry }: { entry: SimulationCategoryEntry }) {
    return (
        <EntryItem
            entry={entry}
            effect={EFFECT_LABELS[entry.effect]}
            note={entry.isOnReceipt && "Só entra quando o recebimento for confirmado"}
            value={<SignedMoney value={entry.amount} />}
        />
    );
}

function SignedMoney({ value }: { value: number }) {
    return (
        <span className={cn(value > 0 && "text-emerald-500/90", value < 0 && "text-rose-500/90")}>
            {formatDifference(value === 0 ? 0 : value)}
        </span>
    );
}

interface GroupRowProps {
    name: string;
    kind: string;
    /** Apoio abaixo do tipo: saldo antes e depois ou aviso, um por linha. */
    lines: string[];
    value: ReactNode;
    children: ReactNode;
}

function GroupRow({ name, kind, lines, value, children }: GroupRowProps) {
    return (
        <Collapsible className="border-b border-border px-3 py-2 last:border-b-0">
            <CollapsibleTrigger className={triggerClassName}>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium" title={name}>
                        {name}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">{kind}</span>
                    {lines.map((line) => (
                        <span key={line} className="block text-[11px] text-muted-foreground tabular-nums">
                            {line}
                        </span>
                    ))}
                </span>
                <span className="shrink-0 font-mono text-xs tabular-nums">{value}</span>
                <ChevronDown aria-hidden className={chevronClassName} />
            </CollapsibleTrigger>
            <CollapsibleContent>
                <ul className="mt-2 flex flex-col gap-1.5 border-l border-border pl-3">{children}</ul>
            </CollapsibleContent>
        </Collapsible>
    );
}

interface EntryItemProps {
    entry: SimulationEntry;
    effect?: string;
    note?: ReactNode;
    value: ReactNode;
}

function EntryItem({ entry: { step, isForecast }, effect, note, value }: EntryItemProps) {
    const { title, dueDate } = step.cycle;

    return (
        <li className="flex items-start justify-between gap-2 text-[11px]">
            <span className="min-w-0">
                <span className={cn("block truncate", isForecast && "italic")} title={title}>
                    {title}
                </span>
                {effect && <span className="block text-muted-foreground">{effect}</span>}
                <span className="block text-muted-foreground">
                    {isForecast ? "Previsto" : "Lançado"}
                    {dueDate && ` • ${formatCivilDate(dueDate)}`}
                </span>
                {note && <span className="block text-muted-foreground">{note}</span>}
            </span>
            <span className="shrink-0 font-mono tabular-nums">{value}</span>
        </li>
    );
}
