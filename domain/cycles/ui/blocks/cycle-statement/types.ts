import type { ReactNode } from "react";
import type { CycleSummaryLabels, CycleSummaryProps } from "@/domain/cycles/ui/components/cycle-summary/types";
import type { CycleDetail } from "@/domain/cycles/models/cycle-detail.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";

/** Extrato de um ciclo: navegador e resumo; os lançamentos entram por `children` (DIR-ARQ-018). */
export interface CycleStatementBlockProps {
    cycleDetail: CycleDetail | null;
    isLoadingDetail: boolean;
    detailError: string | null;
    summaryLabels: CycleSummaryLabels;
    totalAction?: CycleSummaryProps["totalAction"];
    breakdown?: CycleSummaryProps["breakdown"];
    onNavigate: (range: CycleRange) => void;
    children: ReactNode;
}
