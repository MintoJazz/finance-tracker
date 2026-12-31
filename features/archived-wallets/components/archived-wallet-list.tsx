import { AmountSpan } from "@/components/amount-span";
import { renderActionIcon } from "@/components/actions/menu";
import { resolveActions } from "@/components/actions/resolve";
import BalanceAvatar from "@/components/balance-avatar";
import { Button } from "@/components/ui/button";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { ARCHIVED_WALLET_COMMANDS, type ArchivedWalletListContext } from "@/features/archived-wallets/commands/list";
import { formatCivilDate } from "@/lib/formatters";

interface Props {
  items: WalletSummary[];
  context: ArchivedWalletListContext;
}

/** Carteiras arquivadas no desktop: tudo na linha, com a ação à mostra. */
export function ArchivedWalletList({ items, context }: Props) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border">
      {items.map((wallet) => (
        <li key={wallet.id} className="flex items-center gap-3 px-3 py-2.5">
          <BalanceAvatar name={wallet.name} isArchived size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={wallet.name}>
              {wallet.name}
            </p>
            <p className="text-xs text-muted-foreground" title="Última atividade">
              {wallet.lastActivityAt ? formatCivilDate(wallet.lastActivityAt) : "Sem atividade"}
            </p>
          </div>
          <AmountSpan amount={wallet.amount} isCancelled className="shrink-0 text-sm" />
          {resolveActions(ARCHIVED_WALLET_COMMANDS, { ...context, item: wallet }).map((action) => (
            <Button
              key={action.id}
              variant="outline"
              size="icon-sm"
              title={String(action.label)}
              aria-label={`${action.label} ${wallet.name}`}
              onClick={() => void action.onClick?.()}
            >
              {renderActionIcon(action.icon, "size-4")}
            </Button>
          ))}
        </li>
      ))}
    </ul>
  );
}
