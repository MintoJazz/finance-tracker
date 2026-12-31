import { useState } from "react";
import { X } from "lucide-react";
import { AmountSpan } from "@/components/amount-span";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";
import { SideDrawer } from "@/components/side-drawer";
import { Button } from "@/components/ui/button";
import { ItemActions, ItemContent, ItemDescription } from "@/components/ui/item";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { counterpartyLabel } from "@/features/agreements-planner/components/counterparty-labels";
import { plannerCycleKey } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import type { PlannerSimulationStep } from "@/features/agreements-planner/types";
import { formatCivilDate } from "@/lib/formatters";
import { FlushItem, FlushItemTitle } from "./flush-item";
import { UNLISTED_ROW_KEY } from "./simulation-groups";
import { StackedRowTrigger } from "./simulation-row";
import { useSimulationRowDrawer } from "./simulation-row-drawers";

interface Props {
    /** Só os escolhidos que não estão na lista da tela: de outro período ou escondidos pelo filtro. */
    steps: PlannerSimulationStep[];
    onRemove: (item: CycleListItem) => void;
}

const formatUnlisted = (count: number) => `${count} fora desta lista`;
const UNLISTED_DESCRIPTION = "De outro período ou escondidos pelo filtro";

/** Lateral: a linha abre, na frente da simulação, os escolhidos que a lista não mostra: só lá eles podem ser tirados um a um. */
export function SimulationUnlisted({ steps, onRemove }: Props) {
    const { isMounted, isOpen, onOpen, onClose } = useSimulationRowDrawer(UNLISTED_ROW_KEY);
    if (steps.length === 0) return null;

    return (
        <div>
            <StackedRowTrigger onClick={onOpen} aria-expanded={isOpen}>
                <ItemContent>
                    <FlushItemTitle>{formatUnlisted(steps.length)}</FlushItemTitle>
                </ItemContent>
            </StackedRowTrigger>
            {isMounted && (
                <SideDrawer isOpen={isOpen} onClose={onClose} title={formatUnlisted(steps.length)} description={UNLISTED_DESCRIPTION} flush>
                    <UnlistedItems steps={steps} onRemove={onRemove} />
                </SideDrawer>
            )}
        </div>
    );
}

interface StackedProps extends Props {
    /** O cálculo demora mais que o toque: o ciclo tirado sai da gaveta antes de sair de `steps`. */
    isSelected: (item: CycleListItem) => boolean;
}

/** Gaveta: a linha empilha outra com os mesmos ciclos. Tirar o último a fecha. */
export function SimulationUnlistedStacked({ steps, isSelected, onRemove }: StackedProps) {
    const [isOpen, setIsOpen] = useState(false);
    const remaining = steps.filter(({ cycle }) => isSelected(cycle));
    if (steps.length === 0) return null;

    // Tirado o último, a lista antiga fica até a gaveta terminar de fechar, para não aparecer vazia.
    const visible = remaining.length > 0 ? remaining : steps;

    return (
        <div className="overflow-hidden rounded-lg border border-border">
            <StackedRowTrigger onClick={() => setIsOpen(true)}>
                <ItemContent>
                    <FlushItemTitle className="text-[12.5px]">{formatUnlisted(visible.length)}</FlushItemTitle>
                </ItemContent>
            </StackedRowTrigger>
            <EntityDrawer open={isOpen && remaining.length > 0} onOpenChange={setIsOpen} trigger={null}>
                <DrawerHeader>
                    <DrawerHeader.Title>{formatUnlisted(visible.length)}</DrawerHeader.Title>
                    <DrawerHeader.Meta>
                        <DrawerHeader.Context>{UNLISTED_DESCRIPTION}</DrawerHeader.Context>
                    </DrawerHeader.Meta>
                </DrawerHeader>
                <EntityDrawer.Section label="Ciclos selecionados">
                    <UnlistedItems
                        steps={visible}
                        onRemove={(item) => {
                            if (remaining.length === 1) setIsOpen(false);
                            onRemove(item);
                        }}
                    />
                </EntityDrawer.Section>
            </EntityDrawer>
        </div>
    );
}

function UnlistedItems({ steps, onRemove }: Props) {
    return (
        <ul className="divide-y divide-border">
            {steps.map(({ cycle, amount }) => {
                const isCredit = cycle.direction === "CREDIT";
                return (
                    <li key={plannerCycleKey(cycle)}>
                        <FlushItem>
                            <ItemContent className="min-w-0">
                                <FlushItemTitle className="text-xs font-normal" title={cycle.title}>
                                    {cycle.title}
                                </FlushItemTitle>
                                <ItemDescription className="line-clamp-1 tabular-nums">
                                    {cycle.dueDate ? formatCivilDate(cycle.dueDate) : "Sem vencimento"}
                                    {cycle.counterparty && ` • ${counterpartyLabel(cycle.counterparty, cycle.direction)}`}
                                </ItemDescription>
                            </ItemContent>
                            <AmountSpan
                                amount={isCredit || amount === 0 ? amount : -amount}
                                isPositive={isCredit}
                                isNegative={!isCredit}
                                className="shrink-0 text-xs"
                            />
                            {/* Margens negativas: o X alinha com a borda da lista, sem o respiro do botão. */}
                            <ItemActions className="-mx-2.5 md:-mx-1.5">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => onRemove(cycle)}
                                    aria-label={`Tirar ${cycle.title} da simulação`}
                                    className="text-muted-foreground max-md:size-9"
                                >
                                    <X />
                                </Button>
                            </ItemActions>
                        </FlushItem>
                    </li>
                );
            })}
        </ul>
    );
}
