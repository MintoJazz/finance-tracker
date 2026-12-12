import { AmountSpan } from "@/components/amount-span";
import { MobileListRow } from "@/components/mobile-list";
import { STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import type { RecurrenceListItem as RecurrenceListItemType } from "@/modules/recurrences/models/schemas/recurrence-item.schema";
import {
    formatRecurrenceDue,
    formatRecurrenceFrequency,
    isDefaultRecurrenceFrequency,
} from "@/modules/recurrences/ui/themes/recurrence.themes";
import { RecurrenceAvatar } from "../recurrence-avatar";
import { hasRecurrenceStatusPill, RecurrenceStatusPill } from "../recurrence-status-badge";

interface Props {
    recurrence: RecurrenceListItemType;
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
 * - Só no painel: categoria completa (pai › filha), frequência, vencimento, próximo vencimento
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
                    {formatRecurrenceDue(recurrence, { withPrefix: true })}
                    {!isDefaultRecurrenceFrequency(recurrence) && (
                        <>
                            {" · "}
                            <span className={STATUS_TEXT_TONE_CLASSES.warning}>
                                {formatRecurrenceFrequency(recurrence)}
                            </span>
                        </>
                    )}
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
            caption={status ?? (category ? <span className="truncate max-w-28">{category.name}</span> : null)}
            dimmed={!isActive}
            onSelect={onSelect}
            className={className}
        />
    );
}
