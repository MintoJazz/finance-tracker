"use client";

import React from "react";
import { Check } from "lucide-react";
import { EntityAvatar } from "@/components/entity-avatar";
import { MobileListRow } from "@/components/mobile-list";
import { StatusPill, STATUS_PILL_CLASSES, STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleSelection } from "../../types/cycle-selection";
import { CycleAmount } from "./amounts";
import {
    CYCLE_AGREEMENT_TYPE_LABELS,
    CYCLE_STATUS_THEME,
    CYCLE_TONE_TO_STATUS_TONE,
    resolveCycleMainAmount,
    resolveCycleStatusLabel,
} from "../../themes/cycle-status";

/** "18/09/2026" → "18/09": na lista o ano fica implícito. */
function formatDayMonth(date: string): string {
    return formatCivilDate(date).slice(0, 5);
}

/** Imagem do ciclo: a do acordo, quando a lista mistura acordos; senão, a situação no tom dela. `size="xl"` é o da gaveta (48px). */
export function CycleAvatar({ item, size = "md" }: { item: CycleListItem; size?: "md" | "xl" }) {
    if (item.agreement) return <EntityAvatar {...item.agreement.target} size={size} />;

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

/** Situação em etiqueta: linha mobile e gaveta (DIR-FE-023). */
export function CycleStatusPill({ item }: { item: CycleListItem }) {
    return (
        <StatusPill tone={CYCLE_TONE_TO_STATUS_TONE[CYCLE_STATUS_THEME[item.status].tone]}>
            {resolveCycleStatusLabel(item.status, item.direction)}
        </StatusPill>
    );
}

/** Situação em texto colorido, sem etiqueta: tabela. */
export function CycleStatusText({ item }: { item: CycleListItem }) {
    return (
        <span
            className={cn(
                "truncate text-xs",
                STATUS_TEXT_TONE_CLASSES[CYCLE_TONE_TO_STATUS_TONE[CYCLE_STATUS_THEME[item.status].tone]]
            )}
        >
            {resolveCycleStatusLabel(item.status, item.direction)}
        </span>
    );
}

function SelectedMark() {
    return (
        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-4" aria-hidden />
        </span>
    );
}

export interface CycleListRowProps {
    item: CycleListItem;
    onSelect?: () => void;
    selection?: CycleSelection;
    className?: string;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Meta: vencimento sem o ano ("Vence 18/09") e, na lista de vários acordos, o tipo do acordo
 * - Valor: valor do ciclo (previsto ou realizado) ou, no pago em parte, o que falta, ou "Sem valor"; cor pela direção, apagado quando é só previsão
 * - Legenda: situação
 * - Imagem/cor: ícone do acordo, na lista de vários acordos; senão, ícone da situação no tom dela;
 *   vira um check quando o ciclo está selecionado
 * - Só no painel: pago × em aberto (resumo; no pago em parte, pago × total), vigência, vencimento completo, transferido, subtítulo
 *   (no perfil, é a própria vigência; entre acordos, sai junto do tipo)
 * - Vínculo: contas ligadas ao ciclo (ex.: a fatura em que a parcela caiu)
 */
export function CycleListRow({ item, onSelect, selection, className }: CycleListRowProps) {
    const isProjected = item.status === "PROJECTED";
    const due = item.dueDate ? `Vence ${formatDayMonth(item.dueDate)}` : "Sem vencimento";

    const { total } = resolveCycleMainAmount(item);

    const isSelecting = selection?.isActive ?? false;
    const isSelectable = selection ? (selection.isSelectable?.(item) ?? true) : false;
    const isSelected = isSelecting && isSelectable && selection!.isSelected(item);
    const toggle = selection && isSelectable ? () => selection.onChange([item], !isSelected) : undefined;

    return (
        <MobileListRow
            media={isSelected ? <SelectedMark /> : <CycleAvatar item={item} />}
            onSelectMedia={isSelecting ? undefined : toggle}
            mediaLabel={`Selecionar ${item.title}`}
            title={<span className={cn(isProjected && "font-normal italic")}>{item.title}</span>}
            titleHint={item.title}
            meta={item.agreement ? `${due} • ${CYCLE_AGREEMENT_TYPE_LABELS[item.agreement.type]}` : due}
            value={
                <>
                    <CycleAmount item={item} />
                    {/* A linha mostra um valor só (DIR-UX-011); quem ouve a tela sabe que ele é o que falta. */}
                    {total !== null && <span className="sr-only">em aberto, de {formatMoney(total)}</span>}
                </>
            }
            caption={<CycleStatusPill item={item} />}
            selected={isSelecting ? isSelected : undefined}
            dimmed={isSelecting && !isSelectable}
            onSelect={isSelecting ? toggle : onSelect}
            className={className}
        />
    );
}
