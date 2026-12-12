import React from "react";
import { MobileListRow } from "@/components/mobile-list";
import { StatusPill } from "@/components/status-pill";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { resolveCounterpartMeta } from "../../themes/statement-item";
import { StatementItemAvatar } from "../statement-item/statement-item-avatar";
import { StatementItemAmount } from "../statement-item/statement-item-amount";

interface StatementListItemProps {
    item: MovementListItem;
    onSelect?: () => void;
    className?: string;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Cabeçalho do grupo: data do lançamento ("Seg, 5 de outubro")
 * - Meta: contraparte, sem prefixo ("→ Reserva", "Fatura Nubank")
 * - Valor: valor na perspectiva da conta; sinal e cor só quando favorável
 * - Legenda: tipo no vocabulário da conta; estornada ocupa o lugar
 * - Imagem/cor: aparência da contraparte ou do tipo
 * - Só no painel: título completo, data exata, contraparte com link para o perfil
 */
export function StatementListItem({ item, onSelect, className }: StatementListItemProps) {
    return (
        <MobileListRow
            media={<StatementItemAvatar item={item} size="md" />}
            title={<span className={item.isReversed ? "line-through" : undefined}>{item.title}</span>}
            titleHint={item.title}
            meta={resolveCounterpartMeta(item.counterpart)}
            value={<StatementItemAmount item={item} className="text-[12.5px]" />}
            caption={item.isReversed ? <StatusPill tone="neutral">Estornada</StatusPill> : item.typeLabel}
            dimmed={item.isReversed}
            onSelect={onSelect}
            className={className}
        />
    );
}
