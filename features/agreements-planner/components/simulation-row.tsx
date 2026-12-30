import { Children, useState, type ComponentProps, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ItemActions, ItemContent, ItemDescription } from "@/components/ui/item";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import { formatCivilDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { FlushItem, FlushItemTitle } from "./flush-item";
import type { SimulationEntry } from "./simulation-groups";
import { signTone, type SimulationRowText, type SimulationTone } from "./simulation-wording";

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

const TONE_CLASSES: Record<SimulationTone, string | undefined> = {
    good: "text-emerald-500/90",
    bad: "text-rose-500/90",
    neutral: undefined,
};

export function SignedMoney({ value }: { value: number }) {
    return <span className={TONE_CLASSES[signTone(value)]}>{formatDifference(value === 0 ? 0 : value)}</span>;
}

const ToneText = ({ tone = "neutral", children }: { tone?: SimulationTone; children: string }) => (
    <span className={TONE_CLASSES[tone]}>{children}</span>
);

interface SimulationRowProps {
    name: string;
    /** Com os saldos, o valor ganha destaque: é o que fica. */
    text: SimulationRowText;
    layout: SimulationLayout;
    children: ReactNode;
}

/** Conta ou categoria: na lateral, abre no lugar; na gaveta, empilha outra, como a dos filtros. */
export function SimulationRow({ layout, ...props }: SimulationRowProps) {
    // Sem nada para abrir, a linha não parece tocável.
    if (Children.count(props.children) === 0) {
        return (
            <div>
                <FlushItem>
                    <RowContent {...props} layout={layout} />
                </FlushItem>
            </div>
        );
    }
    return layout === "drawer" ? <StackedRow {...props} /> : <CollapsibleRow {...props} />;
}

type RowProps = Omit<SimulationRowProps, "layout">;

function CollapsibleRow({ name, text, children }: RowProps) {
    return (
        <Collapsible>
            <FlushItem render={<CollapsibleTrigger />} className="text-left hover:bg-muted/50">
                <RowContent name={name} text={text} layout="sidebar" />
                <ItemActions>
                    <ChevronDown
                        aria-hidden
                        className="size-4 text-muted-foreground transition-transform group-data-panel-open/item:rotate-180"
                    />
                </ItemActions>
            </FlushItem>
            {/* A margem da direita reserva a seta, para os valores formarem uma coluna. */}
            <CollapsibleContent className="border-t border-border bg-muted/50 [--item-end:calc(var(--row-px,0.75rem)+1.5rem)]">
                <ul className="divide-y divide-border">
                    {text.details?.map(({ label, value, tone }) => (
                        <SimulationItem key={label} title={label} value={<ToneText tone={tone}>{value}</ToneText>} />
                    ))}
                    {children}
                </ul>
            </CollapsibleContent>
        </Collapsible>
    );
}

const HEADER_TONES: Record<SimulationTone, DrawerHeaderValueTone> = { good: "success", bad: "danger", neutral: "neutral" };

function StackedRow({ name, text, children }: RowProps) {
    const [isOpen, setIsOpen] = useState(false);
    const { label, value, valueTone, valueLabel, details } = text;

    // A `div` recebe a divisória da lista: o `FlushItem` zera a própria borda.
    return (
        <div>
            <StackedRowTrigger onClick={() => setIsOpen(true)}>
                <RowContent name={name} text={text} layout="drawer" />
            </StackedRowTrigger>
            <EntityDrawer open={isOpen} onOpenChange={setIsOpen} trigger={null}>
                <DrawerHeader>
                    <DrawerHeader.Title>{name}</DrawerHeader.Title>
                    <DrawerHeader.Value tone={HEADER_TONES[valueTone]}>{value}</DrawerHeader.Value>
                    <DrawerHeader.Meta>
                        <DrawerHeader.Context>{valueLabel ?? label}</DrawerHeader.Context>
                    </DrawerHeader.Meta>
                </DrawerHeader>
                {details && (
                    <EntityDrawer.Details>
                        {details.map((detail) => (
                            <EntityDrawer.Detail key={detail.label} label={detail.label}>
                                <span className="font-mono tabular-nums">
                                    <ToneText tone={detail.tone}>{detail.value}</ToneText>
                                </span>
                            </EntityDrawer.Detail>
                        ))}
                    </EntityDrawer.Details>
                )}
                <EntityDrawer.Section label="Ciclos selecionados">
                    <ul className="divide-y divide-border">{children}</ul>
                </EntityDrawer.Section>
            </EntityDrawer>
        </div>
    );
}

/** Linha da gaveta que empilha outra, com a seta das linhas de filtro. */
export function StackedRowTrigger({ children, ...props }: ComponentProps<"button">) {
    return (
        <FlushItem
            render={<button type="button" aria-haspopup="dialog" {...props} />}
            className="min-h-11 text-left hover:bg-muted/50 active:bg-muted"
        >
            {children}
            <ItemActions>
                <ChevronRight aria-hidden className="size-4 text-muted-foreground/60" />
            </ItemActions>
        </FlushItem>
    );
}

function RowContent({ name, text, layout }: Omit<SimulationRowProps, "children">) {
    const isDrawer = layout === "drawer";
    const { label, labelTone, value, valueTone, support, caption, details } = text;

    return (
        <>
            <ItemContent className="min-w-0">
                <FlushItemTitle className={cn(isDrawer && "text-[12.5px]")} title={name}>
                    {name}
                </FlushItemTitle>
                <ItemDescription
                    className={cn(
                        "line-clamp-1",
                        isDrawer && "group-data-[size=xs]/item:text-[11px]",
                        labelTone && TONE_CLASSES[labelTone],
                    )}
                    title={label}
                >
                    {label}
                </ItemDescription>
            </ItemContent>
            <span className="shrink-0 text-right font-mono text-xs font-medium tabular-nums">
                <span className={cn("block", details && "text-sm font-semibold", TONE_CLASSES[valueTone])}>{value}</span>
                {support && <span className={cn("block font-normal", TONE_CLASSES[support.tone])}>{support.text}</span>}
                {/* Letra pequena: a legenda não tira largura do nome quando o valor é maior que ela. */}
                {caption && (
                    <span className={cn("block font-sans text-[10px] font-normal text-muted-foreground", TONE_CLASSES[caption.tone])}>
                        {caption.text}
                    </span>
                )}
            </span>
        </>
    );
}

interface SimulationItemProps {
    title: string;
    value: ReactNode;
    support?: string;
}

/** Ciclo da linha aberta, na lateral ou na gaveta empilhada. */
export function SimulationItem({ title, value, support }: SimulationItemProps) {
    return (
        <li>
            <FlushItem className="pr-[var(--item-end,var(--row-px,0.75rem))]">
                <ItemContent className="min-w-0">
                    <FlushItemTitle className="text-xs font-normal" title={title}>
                        {title}
                    </FlushItemTitle>
                    {support && (
                        <ItemDescription className="line-clamp-1" title={support}>
                            {support}
                        </ItemDescription>
                    )}
                </ItemContent>
                <span className="shrink-0 text-right font-mono text-xs tabular-nums">{value}</span>
            </FlushItem>
        </li>
    );
}
