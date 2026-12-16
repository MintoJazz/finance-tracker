import { AmountSpan } from "@/components/amount-span";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import BalanceAvatar from "@/components/balance-avatar";
import { MobileListRow } from "@/components/mobile-list";
import { STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { getWalletAmountSpanProps } from "@/domain/wallets/ui/themes/balance";
import { formatRelativeCivilDate } from "@/lib/formatters";

interface Props {
  wallet: WalletSummary;
  className?: string;
  onSelect?: () => void;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Meta: última atividade em forma curta ("Movimentada há 2 meses", "Movimentada hoje")
 * - Valor: saldo; cor pelo sinal
 * - Legenda: arquivada, quando for o caso
 * - Imagem/cor: iniciais com cor derivada do nome
 * - Só exceção: "Sem atividade", em cor de aviso
 * - Só no painel: data exata da última atividade
 */
export function WalletRow({ wallet, className, onSelect }: Props) {
  const { name, amount, lastActivityAt, isArchived } = wallet;

  return (
    <MobileListRow
      media={<BalanceAvatar name={name} isArchived={isArchived} size="md" />}
      title={name}
      meta={
        lastActivityAt ? (
          `Movimentada ${formatRelativeCivilDate(lastActivityAt)}`
        ) : (
          <span className={STATUS_TEXT_TONE_CLASSES.warning}>Sem atividade</span>
        )
      }
      value={
        <AmountSpan amount={amount} {...getWalletAmountSpanProps(amount)} isCancelled={isArchived} />
      }
      caption={isArchived ? <ArchivedBadge feminine size="sm" /> : null}
      dimmed={isArchived}
      onSelect={onSelect}
      className={className}
    />
  );
}
