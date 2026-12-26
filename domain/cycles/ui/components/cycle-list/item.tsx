"use client";

import React from "react";
import { AmountSpan } from "@/components/amount-span";
import { MobileListRow } from "@/components/mobile-list";
import { StatusPill, STATUS_PILL_CLASSES } from "@/components/status-pill";
import { formatCivilDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import {
    CYCLE_STATUS_THEME,
    CYCLE_TONE_TO_STATUS_TONE,
    resolveCycleStatusLabel,
    type CycleSettlementLabels,
} from "../../themes/cycle-status";

/** "18/09/2026" → "18/09": na lista o ano fica implícito. */
function formatDayMonth(date: string): string {
    return formatCivilDate(date).slice(0, 5);
}

/** Ícone da situação no tom dela. `size="xl"` é o da gaveta (48px). */
export function CycleStatusAvatar({ item, size = "md" }: { item: CycleListItem; size?: "md" | "xl" }) {
    const theme = CYCLE_STATUS_THEME[item.status];
    const Icon = theme.icon;

    return (
        <span
            className={cn(
                "flex items-center justify-center",
                size === "xl" ? "size-12 rounded-[12px]" : "size-8 rounded-md",
                STATUS_PILL_CLASSES[CYCLE_TONE_TO_STATUS_TONE[theme.tone]]
            )}
        >
            <Icon className={size === "xl" ? "size-6" : "size-4"} aria-hidden />
        </span>
    );
}

export function CycleStatusPill({
    item,
    settlementLabels,
}: {
    item: CycleListItem;
    settlementLabels?: CycleSettlementLabels;
}) {
    return (
        <StatusPill tone={CYCLE_TONE_TO_STATUS_TONE[CYCLE_STATUS_THEME[item.status].tone]}>
            {resolveCycleStatusLabel(item.status, settlementLabels)}
        </StatusPill>
    );
}

export interface CycleListRowProps {
    item: CycleListItem;
    settlementLabels?: CycleSettlementLabels;
    onSelect?: () => void;
    /** Linha escolhida numa lista de seleção (a operação escolhe a fatura). */
    selected?: boolean;
    className?: string;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Meta: vencimento sem o ano ("Vence 18/09")
 * - Valor: valor principal (previsto ou realizado)
 * - Legenda: situação
 * - Imagem/cor: ícone da situação no tom dela
 * - Só no painel: pago × em aberto (resumo), vigência, vencimento completo, transferido
 * - Vínculo: contas ligadas ao ciclo (ex.: a fatura em que a parcela caiu)
 */
export function CycleListRow({ item, settlementLabels, onSelect, selected, className }: CycleListRowProps) {
    const isProjected = item.status === "PROJECTED";

    return (
        <MobileListRow
            media={<CycleStatusAvatar item={item} />}
            title={<span className={cn(isProjected && "font-normal italic")}>{item.title}</span>}
            titleHint={item.title}
            meta={item.dueDate ? `Vence ${formatDayMonth(item.dueDate)}` : "Sem vencimento"}
            value={<AmountSpan amount={item.amount} isCancelled={isProjected} />}
            caption={<CycleStatusPill item={item} settlementLabels={settlementLabels} />}
            onSelect={onSelect}
            selected={selected}
            className={className}
        />
    );
}
