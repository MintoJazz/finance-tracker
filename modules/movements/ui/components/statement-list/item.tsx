import React from "react";
import { MobileListRow } from "@/components/mobile-list";
import { StatusPill } from "@/components/status-pill";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { resolveLinksMeta } from "../../themes/statement-item";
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
 * - Meta: conta principal do outro lado ("→ Itaú", "Fatura Nubank", "Mercado +1")
 * - Valor: valor na perspectiva da conta; sinal e cor só quando favorável
 * - Legenda: tipo no vocabulário da conta; estornada ocupa o lugar
 * - Imagem/cor: aparência da conta principal ou do tipo
 * - Só no painel: título completo, data exata, reserva e parcelamento com a relação
 * - Vínculo: categoria, carteira, cartão (na fatura certa) e conta a pagar/receber, todas as do lançamento
 */
export function StatementListItem({ item, onSelect, className }: StatementListItemProps) {
    return (
        <MobileListRow
            media={<StatementItemAvatar item={item} size="md" />}
            title={<span className={item.isReversed ? "line-through" : undefined}>{item.title}</span>}
            titleHint={item.title}
            meta={resolveLinksMeta(item)}
            value={<StatementItemAmount item={item} className="text-[12.5px]" />}
            caption={item.isReversed ? <StatusPill tone="neutral">Estornada</StatusPill> : item.typeLabel}
            dimmed={item.isReversed}
            onSelect={onSelect}
            className={className}
        />
    );
}
