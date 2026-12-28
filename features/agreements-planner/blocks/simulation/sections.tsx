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
    isComparing: boolean;
    onCompareChange: (isComparing: boolean) => void;
}

/** As seções da gaveta "Detalhes" do mobile, abaixo da diferença. */
export function SimulationSections({ simulation, isComparing, onCompareChange }: Props) {
    const { data, error, isLoading, hasChosen, selection, onClear, onRetry } = simulation;

    if (error) return <SectionError message={error} onRetry={onRetry} />;
    if (!data) return <SimulationSkeleton />;

    const { steps, accounts, toPay, toReceive } = data;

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
                    showWallets={isComparing}
                    onRemove={(item) => selection.onChange([item], false)}
                    onClear={onClear}
                />
            )}
            {!hasChosen && <p className="text-xs text-muted-foreground">{SIMULATION_EMPTY_MOBILE}</p>}
            <EntityDrawer.Section label="Carteiras">
                <SimulationWallets simulation={data} isComparing={isComparing} onCompareChange={onCompareChange} />
            </EntityDrawer.Section>
            {accounts.length > 0 && (
                <EntityDrawer.Section label="Por conta e categoria">
                    <SimulationAccounts accounts={accounts} steps={steps} />
                </EntityDrawer.Section>
            )}
        </div>
    );
}
