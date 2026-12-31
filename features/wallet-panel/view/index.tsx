"use client";

import { DrawerActionBox } from "@/components/actions/drawer-action-box";
import { resolveActions } from "@/components/actions/resolve";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import BalanceAvatar from "@/components/balance-avatar";
import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";
import { SideDrawer } from "@/components/side-drawer";
import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import { ARCHIVE_WALLET_DIALOG, RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { getWalletDrawerValueTone } from "@/domain/wallets/ui/themes/balance";
import { WALLET_PANEL_COMMANDS } from "@/features/wallet-panel/commands/panel";
import { useWalletPanel } from "@/features/wallet-panel/hooks/use-wallet-panel";
import { formatCivilDate, formatInstant, formatMoney } from "@/lib/formatters";

interface Props {
  wallet: WalletDetails;
  /** Drawer da rota filha (a edição), que abre na frente deste. */
  children: React.ReactNode;
}

const runAction = (action: { onClick?: () => void | Promise<void> }) => void action.onClick?.();

/** Painel da carteira ao lado da lista. Só existe no desktop: no celular, a linha abre a gaveta. */
export function WalletPanel({ wallet, children }: Props) {
  const { drawer, commandContext, archiveContext, restoreContext } = useWalletPanel(wallet);
  const actions = resolveActions(WALLET_PANEL_COMMANDS, commandContext);

  return (
    <SideDrawer
      isOpen={drawer.isOpen}
      onClose={drawer.onClose}
      onOpenChangeComplete={drawer.onOpenChangeComplete}
      title="Carteira"
    >
      <DrawerHeader>
        <DrawerHeader.Leading>
          <BalanceAvatar name={wallet.name} isArchived={wallet.isArchived} size="2xl" />
        </DrawerHeader.Leading>
        <DrawerHeader.Title render={<h3 />}>{wallet.name}</DrawerHeader.Title>
        <DrawerHeader.Value tone={getWalletDrawerValueTone(wallet.amount, wallet.isArchived)}>
          {formatMoney(wallet.amount)}
        </DrawerHeader.Value>
        <DrawerHeader.Meta>
          <DrawerHeader.Context>Saldo</DrawerHeader.Context>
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
        <EntityDrawer.Detail label="Criada em">{formatInstant(wallet.createdAt)}</EntityDrawer.Detail>
      </EntityDrawer.Details>

      <EntityDrawer.Section label="Ações">
        <DrawerActionBox
          actions={actions.filter((action) => action.variant !== "destructive")}
          onRun={runAction}
          keepOpen
          className="rounded-none border-0"
        />
      </EntityDrawer.Section>
      <DrawerActionBox
        actions={actions.filter((action) => action.variant === "destructive")}
        onRun={runAction}
        keepOpen
        className="shrink-0"
      />

      <ConfirmDialogDesktop copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
      <ConfirmDialogDesktop copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
      {children}
    </SideDrawer>
  );
}
