"use client";

import { ArchivedBadge } from "@/components/archived/archived-badge";
import BalanceAvatar from "@/components/balance-avatar";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { getWalletDrawerValueTone } from "@/domain/wallets/ui/themes/balance";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import type { ActionInput } from "@/types/actions.types";

interface Props<TContext> {
  /** `null`: gaveta fechada, sem item. */
  wallet: WalletSummary | null;
  onClose: () => void;
  actions: ActionInput<TContext>;
  context: TContext | undefined;
}

export function WalletDrawer<TContext>({ wallet, onClose, actions, context }: Props<TContext>) {
  return (
    <EntityDrawer
      open={wallet !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      trigger={null}
    >
      {wallet && (
        <>
          <DrawerHeader>
            <DrawerHeader.Leading>
              <BalanceAvatar name={wallet.name} isArchived={wallet.isArchived} size="2xl" />
            </DrawerHeader.Leading>
            <DrawerHeader.Title>{wallet.name}</DrawerHeader.Title>
            <DrawerHeader.Value tone={getWalletDrawerValueTone(wallet.amount, wallet.isArchived)}>
              {formatMoney(wallet.amount)}
            </DrawerHeader.Value>
            <DrawerHeader.Meta>
              <DrawerHeader.Context>Carteira</DrawerHeader.Context>
              {wallet.isArchived && (
                <DrawerHeader.Badge>
                  <ArchivedBadge feminine size="sm" />
                </DrawerHeader.Badge>
              )}
            </DrawerHeader.Meta>
          </DrawerHeader>

          <EntityDrawer.Details>
            <EntityDrawer.Detail label="Última atividade">
              {wallet.lastActivityAt ? formatCivilDate(wallet.lastActivityAt) : "—"}
            </EntityDrawer.Detail>
          </EntityDrawer.Details>
        </>
      )}
      <EntityDrawer.Actions actions={actions} context={context} />
      <EntityDrawer.DangerActions actions={actions} context={context} />
    </EntityDrawer>
  );
}
