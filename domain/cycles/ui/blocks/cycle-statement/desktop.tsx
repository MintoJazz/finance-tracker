"use client";

import { useMemo } from "react";
import { ErrorView } from "@/components/error-view";
import { formatCivilDate } from "@/lib/formatters";
import { CycleNavigatorDesktop } from "@/domain/cycles/ui/components/cycle-navigator/desktop";
import { CycleSummaryDesktop } from "@/domain/cycles/ui/components/cycle-summary/desktop";
import { CYCLE_STATUS_THEME } from "@/domain/cycles/ui/themes/cycle-status";
import type { CycleStatementBlockProps } from "./types";

export function CycleStatementBlockDesktop({
    cycleDetail,
    isLoadingDetail,
    detailError,
    summaryLabels,
    totalAction,
    breakdown,
    onNavigate,
    children,
}: CycleStatementBlockProps) {
    const statusInfo = useMemo(() => {
        if (!cycleDetail) {
            return { label: "Carregando...", tone: "neutral" as const };
        }
        const { label, tone } = CYCLE_STATUS_THEME[cycleDetail.status];
        return { label, tone };
    }, [cycleDetail]);

    const formattedPeriod = useMemo(() => {
        if (!cycleDetail) return "";
        return `${formatCivilDate(cycleDetail.from)} a ${formatCivilDate(cycleDetail.to)}`;
    }, [cycleDetail]);

    const formattedDueDate = useMemo(() => {
        if (!cycleDetail?.dueDate) return "";
        return formatCivilDate(cycleDetail.dueDate);
    }, [cycleDetail]);

    return (
        <>
            {/* 1. Navegador de Ciclo */}
            <CycleNavigatorDesktop
                title={cycleDetail?.label ?? "Carregando ciclo..."}
                status={statusInfo}
                canPrev={Boolean(cycleDetail?.prev)}
                canNext={Boolean(cycleDetail?.next)}
                onPrev={() => cycleDetail?.prev && onNavigate(cycleDetail.prev)}
                onNext={() => cycleDetail?.next && onNavigate(cycleDetail.next)}
                isLoading={isLoadingDetail}
            />

            {/* Tratamento de Erro do Ciclo */}
            {detailError && (
                <ErrorView title="Erro ao carregar ciclo" error={detailError} />
            )}

            {/* 2. Resumo de Valores e Metadados (separado do navegador, como no planner) */}
            <CycleSummaryDesktop
                labels={summaryLabels}
                totalAction={totalAction}
                breakdown={breakdown}
                total={cycleDetail?.totalAmount ?? 0}
                paid={cycleDetail?.paidAmount ?? 0}
                open={cycleDetail?.remainingAmount ?? 0}
                period={formattedPeriod}
                dueDate={formattedDueDate}
                isLoading={isLoadingDetail}
            />

            {children}
        </>
    );
}
