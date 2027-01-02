"use client";

import { useWizard } from "@/components/wizard";
import { ValuesBadge } from "@/domain/installments/ui/components/values-badge";
import type { LiveSummaryState } from "./live-summary";

/** O resumo fixo no topo dos passos de edição; a revisão já mostra os valores. */
export function ValuesSummaryBadge({ summary }: { summary: LiveSummaryState }) {
    const { step } = useWizard();
    return step.id === "review" ? null : <ValuesBadge {...summary} />;
}
