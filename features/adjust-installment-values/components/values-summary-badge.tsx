"use client";

import { Badge } from "@/components/ui/badge";
import { useWizard } from "@/components/wizard";
import { formatMoney } from "@/lib/formatters";
import type { LiveSummaryState } from "./live-summary";

/**
 * Resumo fixo centralizado no topo dos passos de edição, em uma badge pequena:
 * ex.: "12x · R$ 100,00 · Total R$ 1.200,00"
 */
export function ValuesSummaryBadge({ summary }: { summary: LiveSummaryState }) {
    const { step } = useWizard();
    if (step.id === "review") return null;

    return (
        <div className="flex justify-center pt-1">
            <Badge
                variant="outline"
                className="gap-1.5 px-2.5 py-1.5 bg-accent text-[11px] leading-none font-normal tabular-nums text-muted-foreground border-0 inline-flex items-center"
            >
                <span className="font-medium text-foreground">{summary.totalInstallments}x</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-foreground">{formatMoney(summary.installmentAmount)}</span>
                <span aria-hidden="true">·</span>
                <span>Total</span>
                <strong className="font-medium text-foreground">{formatMoney(summary.totalAmount)}</strong>
            </Badge>
        </div>
    );
}
