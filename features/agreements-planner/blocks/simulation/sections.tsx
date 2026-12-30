"use client";

import { EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { Button } from "@/components/ui/button";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationAccounts } from "@/features/agreements-planner/components/simulation-accounts";
import { SimulationSkeleton } from "@/features/agreements-planner/components/simulation-skeleton";
import { SimulationUnlisted } from "@/features/agreements-planner/components/simulation-unlisted";
import { SimulationWallets } from "@/features/agreements-planner/components/simulation-wallets";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { countSelected, formatSelectedCount, type SimulationSlice } from "./types";

interface Props {
    simulation: SimulationSlice;
    /** O ciclo está na lista da tela, onde pode ser desmarcado. */
    isListed: (cycle: CycleListItem) => boolean;
    showBalances: boolean;
    onShowBalancesChange: (showBalances: boolean) => void;
    onRemove: (item: CycleListItem) => void;
    onClear: () => void;
}

/**
 * As seções da gaveta da simulação no mobile, abaixo da diferença. Os escolhidos já aparecem marcados
 * na lista, então aqui há só a contagem e os que não estão nela.
 */
export function SimulationSections({
    simulation,
    isListed,
    showBalances,
    onShowBalancesChange,
    onRemove,
    onClear,
}: Props) {
    const { data, error, isLoading, onRetry } = simulation;

    // Fora do conteúdo calculado, para "Limpar" continuar ao alcance no carregamento e no erro.
    const selected = (
        <div className="flex min-h-11 items-center justify-between gap-2 pl-1">
            <p className="text-xs text-muted-foreground">{formatSelectedCount(countSelected(simulation))}</p>
            <Button type="button" variant="ghost" size="lg" onClick={onClear} className="text-xs">
                Limpar
            </Button>
        </div>
    );

    if (error || !data) {
        return (
            <>
                {error ? <SectionError message={error} onRetry={onRetry} /> : <SimulationSkeleton />}
                {selected}
            </>
        );
    }

    const { steps, balances, categories, toPay, toReceive } = data;
    const unlisted = steps.filter(({ cycle }) => !isListed(cycle));

    return (
        <div aria-busy={isLoading} className={cn("flex flex-col gap-3 transition-opacity", isLoading && "opacity-60")}>
            <EntityDrawer.Summary>
                <ProgressSummary
                    start={{ label: "A receber", value: formatMoney(toReceive) }}
                    end={{ label: "A pagar", value: formatMoney(toPay) }}
                    percent={toPercent(toReceive, toReceive + toPay)}
                    tone="success"
                    restTone={toPay > 0 ? "danger" : undefined}
                />
            </EntityDrawer.Summary>
            <EntityDrawer.Section label="Saldos">
                <SimulationWallets simulation={data} showBalances={showBalances} onShowBalancesChange={onShowBalancesChange} />
            </EntityDrawer.Section>
            {balances.length + categories.length > 0 && (
                <EntityDrawer.Section label="Por conta e categoria">
                    <SimulationAccounts
                        layout="drawer"
                        balances={balances}
                        categories={categories}
                        steps={steps}
                        showBalances={showBalances}
                    />
                </EntityDrawer.Section>
            )}
            {selected}
            {unlisted.length > 0 && (
                <div className="overflow-hidden rounded-lg border border-border">
                    <SimulationUnlisted steps={unlisted} onRemove={onRemove} />
                </div>
            )}
        </div>
    );
}
