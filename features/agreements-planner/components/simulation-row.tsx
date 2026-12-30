import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ItemActions, ItemContent, ItemDescription } from "@/components/ui/item";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import { formatCivilDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { FlushItem, FlushItemTitle } from "./flush-item";
import type { SimulationEntry } from "./simulation-groups";

/** Textos no tamanho da lista de recorrências, na lateral do desktop, ou no das outras seções da gaveta, no mobile. */
export type SimulationLayout = "sidebar" | "drawer";

export const AWAITING_RECEIPT = "Aguarda confirmação";

/** "Gasto • Previsto • 31/12/2026". */
export const entrySupport = ({ step, isForecast }: SimulationEntry, effect?: string, isOnReceipt = false) =>
    [
        effect,
        isOnReceipt ? AWAITING_RECEIPT : isForecast ? "Previsto" : "Lançado",
        step.cycle.dueDate && formatCivilDate(step.cycle.dueDate),
    ]
        .filter(Boolean)
        .join(" • ");

export function SignedMoney({ value }: { value: number }) {
    return (
        <span className={cn(value > 0 && "text-emerald-500/90", value < 0 && "text-rose-500/90")}>
            {formatDifference(value === 0 ? 0 : value)}
        </span>
    );
}

interface SimulationRowProps {
    name: string;
    label: string;
    value: ReactNode;
    /** Abaixo do valor, que então ganha destaque: é o saldo, e aqui fica a mudança. */
    valueSupport?: ReactNode;
    layout: SimulationLayout;
    children: ReactNode;
}

/** Linha que abre no lugar. */
export function SimulationRow({ name, label, value, valueSupport, layout, children }: SimulationRowProps) {
    const isDrawer = layout === "drawer";

    return (
        <Collapsible>
            <FlushItem render={<CollapsibleTrigger />} className="text-left hover:bg-muted/50">
                <ItemContent className="min-w-0">
                    <FlushItemTitle className={cn(isDrawer && "text-[12.5px]")} title={name}>
                        {name}
                    </FlushItemTitle>
                    <ItemDescription className={cn("line-clamp-1", isDrawer && "group-data-[size=xs]/item:text-[11px]")} title={label}>
                        {label}
                    </ItemDescription>
                </ItemContent>
                <span className="shrink-0 text-right font-mono text-xs font-medium tabular-nums">
                    {valueSupport ? <span className="block text-sm font-semibold">{value}</span> : value}
                    {valueSupport && <span className="block font-normal text-muted-foreground">{valueSupport}</span>}
                </span>
                <ItemActions>
                    <ChevronDown
                        aria-hidden
                        className="size-4 text-muted-foreground transition-transform group-data-panel-open/item:rotate-180"
                    />
                </ItemActions>
            </FlushItem>
            <CollapsibleContent className="border-t border-border bg-muted/50">
                <ul className="divide-y divide-border">{children}</ul>
            </CollapsibleContent>
        </Collapsible>
    );
}

interface SimulationItemProps {
    title: string;
    value: ReactNode;
    support: string;
    supportValue?: string;
}

/** Item da linha aberta: o fundo o separa dela, e a margem da direita reserva a seta, para os valores formarem uma coluna. */
export function SimulationItem({ title, value, support, supportValue }: SimulationItemProps) {
    return (
        <li>
            <FlushItem className="pr-[calc(var(--row-px,0.75rem)+1.5rem)]">
                <ItemContent className="min-w-0">
                    <FlushItemTitle className="text-xs font-normal" title={title}>
                        {title}
                    </FlushItemTitle>
                    <ItemDescription className="line-clamp-1" title={support}>
                        {support}
                    </ItemDescription>
                </ItemContent>
                <span className="shrink-0 text-right font-mono text-xs tabular-nums">
                    <span className="block">{value}</span>
                    {supportValue && <span className="block">{supportValue}</span>}
                </span>
            </FlushItem>
        </li>
    );
}
