import { CardSummary } from "@/modules/cards/models/card.schema";
import { BalanceAvatar } from "@/components/balance-avatar";
import { MobileListRow } from "@/components/mobile-list";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { toPercent } from "@/components/entity-drawer";
import { formatMoney, formatMoneyShort } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface Props {
    card: CardSummary;
    onSelect?: () => void;
    className?: string;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Meta: fechamento e vencimento ("Fecha 3 · Vence 10")
 * - Valor: limite disponível
 * - Legenda: limite total em forma curta ("de 35.000"); arquivado ocupa o lugar
 * - Barra: parte do limite ainda disponível
 * - Imagem/cor: iniciais com cor derivada do nome
 * - Só no painel: nome completo, usado × limite total (resumo), dia de fechamento e de vencimento
 */
export default function CardListItem({ card, onSelect, className }: Props) {
    const { name, limit, availableLimit, dueDay, closingDay, isArchived } = card;

    return (
        <MobileListRow
            media={<BalanceAvatar name={name} isArchived={isArchived} size="md" />}
            title={name}
            meta={`Fecha ${closingDay} · Vence ${dueDay}`}
            value={
                <span className={cn("font-medium text-foreground", isArchived && "text-muted-foreground")}>
                    {formatMoney(availableLimit)}
                </span>
            }
            caption={isArchived ? <ArchivedBadge size="sm" /> : `de ${formatMoneyShort(limit)}`}
            progress={isArchived ? null : toPercent(availableLimit, limit)}
            dimmed={isArchived}
            onSelect={onSelect}
            className={className}
        />
    );
}
