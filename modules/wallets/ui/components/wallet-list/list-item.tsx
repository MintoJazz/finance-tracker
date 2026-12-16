import { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { AmountSpan } from "@/components/amount-span";
import BalanceAvatar from "@/components/balance-avatar";
import { MobileListRow } from "@/components/mobile-list";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import { formatRelativeCivilDate } from "@/lib/formatters";

interface Props {
    wallet: WalletSummary;
    className?: string;
    onSelect?: () => void;
}

/** "Movimentada há 2 meses": mais curto e mais útil que a data, que fica na gaveta. */
export function formatWalletActivity(lastActivityAt: string): string {
    return `Movimentada ${formatRelativeCivilDate(lastActivityAt)}`;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Meta: última atividade em forma curta ("Movimentada há 2 meses")
 * - Valor: saldo; cor pelo sinal
 * - Legenda: arquivada, quando for o caso
 * - Imagem/cor: iniciais com cor derivada do nome
 * - Só exceção: "Sem atividade", em cor de aviso
 * - Só no painel: saldo e data exata da última atividade
 */
export default function WalletListItem({ wallet, className, onSelect }: Props) {
    const { name, amount, lastActivityAt, isArchived } = wallet;

    return (
        <MobileListRow
            media={<BalanceAvatar name={name} isArchived={isArchived} size="md" />}
            title={name}
            meta={
                lastActivityAt ? (
                    formatWalletActivity(lastActivityAt)
                ) : (
                    // Sem atividade é exceção: ganha cor de alerta.
                    <span className={STATUS_TEXT_TONE_CLASSES.warning}>Sem atividade</span>
                )
            }
            value={
                <AmountSpan
                    amount={amount}
                    isNegative={amount < 0}
                    isPositive={amount > 0}
                    isCancelled={isArchived}
                />
            }
            caption={isArchived ? <ArchivedBadge feminine size="sm" /> : null}
            dimmed={isArchived}
            onSelect={onSelect}
            className={className}
        />
    );
}
