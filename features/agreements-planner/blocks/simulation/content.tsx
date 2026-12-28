"use client";

import { EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationAccounts } from "@/features/agreements-planner/components/simulation-accounts";
import { SimulationSteps } from "@/features/agreements-planner/components/simulation-steps";
import { SimulationWallets } from "@/features/agreements-planner/components/simulation-wallets";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { SimulationSlice } from "./types";

interface Props {
    simulation: SimulationSlice;
    isComparing: boolean;
    onCompareChange: (isComparing: boolean) => void;
    emptyHint: string;
}

/** As seções da simulação, abaixo da diferença: na lateral do desktop e na gaveta "Detalhes" do mobile. */
export function SimulationContent({ simulation, isComparing, onCompareChange, emptyHint }: Props) {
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
            {!hasChosen && <p className="text-xs text-muted-foreground">{emptyHint}</p>}
            <SimulationWallets simulation={data} isComparing={isComparing} onCompareChange={onCompareChange} />
            {accounts.length > 0 && <SimulationAccounts accounts={accounts} steps={steps} />}
        </div>
    );
}

export function SimulationSkeleton() {
    return (
        <div aria-busy className="flex flex-col gap-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
        </div>
    );
}
