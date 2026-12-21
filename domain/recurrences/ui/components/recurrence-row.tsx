import { AmountSpan } from "@/components/amount-span";
import { MobileListRow } from "@/components/mobile-list";
import { STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import {
    formatRecurrenceDue,
    formatRecurrenceFrequency,
    isDefaultRecurrenceFrequency,
} from "@/domain/recurrences/ui/themes/recurrence";
import { RecurrenceAvatar } from "@/domain/recurrences/ui/components/recurrence-avatar";
import { hasRecurrenceStatusPill, RecurrenceStatusPill } from "@/domain/recurrences/ui/components/recurrence-status-badge";

interface Props {
    recurrence: RecurrenceSummary;
    className?: string;
    onSelect?: () => void;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Meta: vencimento ("Vence dia 15")
 * - Valor: valor vigente; cor pela direção (receita × despesa)
 * - Legenda: situação (em atraso, inativa); sem situação, a categoria
 * - Imagem/cor: ícone e cor da categoria
 * - Só exceção: frequência diferente de mensal, em cor de aviso
 * - Só no painel: frequência, vencimento, próximo vencimento, categoria completa (pai › filha)
 */
export default function RecurrenceListItem({ recurrence, className, onSelect }: Props) {
    const { name, direction, currentAmount, isActive, category } = recurrence;
    const status = hasRecurrenceStatusPill(recurrence) ? <RecurrenceStatusPill item={recurrence} /> : null;

    return (
        <MobileListRow
            media={<RecurrenceAvatar item={recurrence} size="md" />}
            title={name}
            meta={
                <>
                    { category ? <span className="truncate max-w-28">{category.name}</span> : null }
                </>
            }
            value={
                <AmountSpan
                    amount={currentAmount}
                    isPositive={isActive && direction === "CREDIT"}
                    isNegative={isActive && direction === "DEBIT"}
                    isCancelled={!isActive}
                />
            }
            caption={status ?? formatRecurrenceDue(recurrence, { withPrefix: true })}
            dimmed={!isActive}
            onSelect={onSelect}
            className={className}
        />
    );
}
