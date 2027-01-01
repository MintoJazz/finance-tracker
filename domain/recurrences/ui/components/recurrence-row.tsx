import { AmountSpan } from "@/components/amount-span";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { MobileListRow } from "@/components/mobile-list";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { RecurrenceAvatar } from "@/domain/recurrences/ui/components/recurrence-avatar";
import {
    hasRecurrenceStatusPill,
    RecurrenceStatusPill,
} from "@/domain/recurrences/ui/components/recurrence-status-badge";
import { formatRecurrenceDue } from "@/domain/recurrences/ui/themes/recurrence";

interface Props {
    recurrence: RecurrenceSummary;
    className?: string;
    onSelect?: () => void;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Meta: categoria (subcategoria)
 * - Valor: valor vigente, ou "Sem valor"; cor pela direção (receita × despesa), riscado se inativa ou arquivada
 * - Legenda: arquivada ou situação (em atraso, inativa); sem nenhuma, o vencimento ("Vence dia 15")
 * - Imagem/cor: ícone e cor da categoria, apagados quando inativa
 * - Só no painel: frequência, próximo vencimento
 * - Vínculo: carteira ou cartão sugerido, quando há um, e categoria completa (pai › filha), esta sem destino
 */
export function RecurrenceRow({ recurrence, className, onSelect }: Props) {
    const { name, direction, currentAmount, isActive, isArchived, category } = recurrence;
    const live = isActive && !isArchived;

    return (
        <MobileListRow
            media={<RecurrenceAvatar item={recurrence} size="md" />}
            title={name}
            meta={category ? <span className="truncate max-w-28">{category.name}</span> : null}
            value={
                <AmountSpan
                    amount={currentAmount}
                    isPositive={live && direction === "CREDIT"}
                    isNegative={live && direction === "DEBIT"}
                    isCancelled={!live}
                />
            }
            caption={
                isArchived ? (
                    <ArchivedBadge feminine size="sm" />
                ) : hasRecurrenceStatusPill(recurrence) ? (
                    <RecurrenceStatusPill item={recurrence} />
                ) : (
                    formatRecurrenceDue(recurrence, { withPrefix: true })
                )
            }
            dimmed={!live}
            onSelect={onSelect}
            className={className}
        />
    );
}
