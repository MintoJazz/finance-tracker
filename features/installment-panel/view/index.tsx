"use client";

import { DrawerActionBox } from "@/components/actions/drawer-action-box";
import { resolveActions } from "@/components/actions/resolve";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { EntityAvatar } from "@/components/entity-avatar";
import { DrawerHeader, EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { SideDrawer } from "@/components/side-drawer";
import { isInstallmentPaid } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { ARCHIVE_INSTALLMENT_DIALOG, closeInstallmentDialog, DISCARD_INSTALLMENT_DIALOG, RESTORE_INSTALLMENT_DIALOG } from "@/domain/installments/ui/messages";
import { InstallmentAvatar } from "@/domain/installments/ui/components/installment-avatar";
import { InstallmentStatusPill } from "@/domain/installments/ui/components/installment-status-badge";
import { formatInstallmentNextDue, getInstallmentSourceLabel, INSTALLMENT_TYPE_LABELS } from "@/domain/installments/ui/themes/installment";
import { INSTALLMENT_PANEL_COMMANDS } from "@/features/installment-panel/commands/panel";
import { useInstallmentPanel } from "@/features/installment-panel/hooks/use-installment-panel";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cardHref, walletHref } from "@/lib/routes";

interface Props {
  installment: InstallmentSummary;
  /** Drawer da rota filha (editar ou ajustar), que abre na frente deste. */
  children: React.ReactNode;
}

const runAction = (action: { onClick?: () => void | Promise<void> }) => void action.onClick?.();

/** Painel do parcelamento ao lado da lista. Só existe no desktop: no celular, a linha abre a gaveta. */
export function InstallmentPanel({ installment, children }: Props) {
  const { drawer, commandContext, archiveContext, restoreContext, closeContext, closePreview, discardContext } = useInstallmentPanel(installment);
  const actions = resolveActions(INSTALLMENT_PANEL_COMMANDS, commandContext);

  return (
    <SideDrawer
      isOpen={drawer.isOpen}
      onClose={drawer.onClose}
      onOpenChangeComplete={drawer.onOpenChangeComplete}
      title="Parcelamento"
    >
      <DrawerHeader>
        <DrawerHeader.Leading>
          <InstallmentAvatar item={installment} size="xl" />
        </DrawerHeader.Leading>
        <DrawerHeader.Title render={<h3 />}>{installment.name}</DrawerHeader.Title>
        <DrawerHeader.Value tone={isInstallmentPaid(installment) ? "muted" : "danger"}>
          {formatMoney(installment.installmentAmount)}
        </DrawerHeader.Value>
        <DrawerHeader.Meta>
          <DrawerHeader.Context>{getInstallmentSourceLabel(installment)}</DrawerHeader.Context>
          <DrawerHeader.Badge>
            {installment.isArchived ? <ArchivedBadge size="sm" /> : <InstallmentStatusPill item={installment} />}
          </DrawerHeader.Badge>
        </DrawerHeader.Meta>
      </DrawerHeader>

      <EntityDrawer.Summary>
        <ProgressSummary
          start={{ label: "Pago", value: formatMoney(installment.paidAmount) }}
          end={{ label: "Total", value: formatMoney(installment.totalAmount) }}
          percent={toPercent(installment.paidAmount, installment.totalAmount)}
          tone="success"
        />
      </EntityDrawer.Summary>

      <EntityDrawer.Details>
        {!installment.card && (
          <EntityDrawer.Detail label="Origem">{INSTALLMENT_TYPE_LABELS[installment.type]}</EntityDrawer.Detail>
        )}
        <EntityDrawer.Detail label="Parcelas">
          {installment.paidInstallments} de {installment.totalInstallments} pagas
        </EntityDrawer.Detail>
        <EntityDrawer.Detail label="Próximo vencimento">{formatInstallmentNextDue(installment)}</EntityDrawer.Detail>
        {installment.purchaseDate && (
          <EntityDrawer.Detail label="Compra">{formatCivilDate(installment.purchaseDate)}</EntityDrawer.Detail>
        )}
      </EntityDrawer.Details>

      <EntityDrawer.Links>
        {installment.card && (
          <EntityDrawer.Link
            media={<EntityAvatar {...installment.card} />}
            label="Cartão"
            name={installment.card.name}
            href={cardHref(installment.card.id)}
          />
        )}
        {installment.wallet && (
          <EntityDrawer.Link
            media={<EntityAvatar {...installment.wallet} />}
            label="Carteira"
            name={installment.wallet.name}
            href={walletHref(installment.wallet.id)}
          />
        )}
        {installment.category && (
          <EntityDrawer.Link
            media={<EntityAvatar {...installment.category} />}
            label="Categoria"
            name={`${installment.category.parentName} › ${installment.category.name}`}
          />
        )}
      </EntityDrawer.Links>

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

      <ConfirmDialogDesktop copy={ARCHIVE_INSTALLMENT_DIALOG} {...archiveContext} />
      <ConfirmDialogDesktop copy={RESTORE_INSTALLMENT_DIALOG} {...restoreContext} />
      <ConfirmDialogDesktop copy={closeInstallmentDialog(closePreview)} {...closeContext} />
      <ConfirmDialogDesktop copy={DISCARD_INSTALLMENT_DIALOG} {...discardContext} />
      {children}
    </SideDrawer>
  );
}
