"use client";

import { EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationAccounts } from "@/features/agreements-planner/components/simulation-accounts";
import { SimulationSkeleton } from "@/features/agreements-planner/components/simulation-skeleton";
import { SimulationSteps } from "@/features/agreements-planner/components/simulation-steps";
import { SimulationWallets } from "@/features/agreements-planner/components/simulation-wallets";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { SIMULATION_EMPTY_MOBILE, type SimulationSlice } from "./types";

interface Props {
    simulation: SimulationSlice;
    showBalances: boolean;
    onShowBalancesChange: (showBalances: boolean) => void;
}

/** As seções da gaveta "Detalhes" do mobile, abaixo da diferença. */
export function SimulationSections({ simulation, showBalances, onShowBalancesChange }: Props) {
    const { data, error, isLoading, hasChosen, selection, onClear, onRetry } = simulation;

    if (error) return <SectionError message={error} onRetry={onRetry} />;
    if (!data) return <SimulationSkeleton />;

    const { steps, balances, categories, toPay, toReceive } = data;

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
            {steps.length > 0 && (
                <SimulationSteps
                    steps={steps}
                    showWallets={showBalances}
                    onRemove={(item) => selection.onChange([item], false)}
                    onClear={onClear}
                />
            )}
            {!hasChosen && <p className="text-xs text-muted-foreground">{SIMULATION_EMPTY_MOBILE}</p>}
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
        </div>
    );
}
