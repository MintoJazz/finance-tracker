"use client";

import { DrawerActionBox } from "@/components/actions/drawer-action-box";
import { resolveActions } from "@/components/actions/resolve";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { EntityAvatar } from "@/components/entity-avatar";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";
import { SideDrawer } from "@/components/side-drawer";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import { ARCHIVE_RECURRENCE_DIALOG, RESTORE_RECURRENCE_DIALOG } from "@/domain/recurrences/ui/messages";
import { RecurrenceAvatar } from "@/domain/recurrences/ui/components/recurrence-avatar";
import { RecurrencePaymentMethodLink } from "@/domain/recurrences/ui/components/recurrence-payment-method-link";
import { RecurrenceStatusPill } from "@/domain/recurrences/ui/components/recurrence-status-badge";
import { formatRecurrenceDue, formatRecurrenceFrequency, getRecurrenceValueTone } from "@/domain/recurrences/ui/themes/recurrence";
import { RECURRENCE_PANEL_COMMANDS } from "@/features/recurrence-panel/commands/panel";
import { useRecurrencePanel } from "@/features/recurrence-panel/hooks/use-recurrence-panel";
import { formatCivilDate, formatOptionalMoney } from "@/lib/formatters";

interface Props {
  recurrence: RecurrenceDetails;
  /** Drawer da rota filha (editar ou ajustar), que abre na frente deste. */
  children: React.ReactNode;
}

const runAction = (action: { onClick?: () => void | Promise<void> }) => void action.onClick?.();

/** Painel da recorrência ao lado da lista. Só existe no desktop: no celular, a linha abre a gaveta. */
export function RecurrencePanel({ recurrence, children }: Props) {
  const { drawer, commandContext, archiveContext, restoreContext } = useRecurrencePanel(recurrence);
  const actions = resolveActions(RECURRENCE_PANEL_COMMANDS, commandContext);

  return (
    <SideDrawer
      isOpen={drawer.isOpen}
      onClose={drawer.onClose}
      onOpenChangeComplete={drawer.onOpenChangeComplete}
      title="Recorrência"
    >
      <DrawerHeader>
        <DrawerHeader.Leading>
          <RecurrenceAvatar item={recurrence} size="xl" />
        </DrawerHeader.Leading>
        <DrawerHeader.Title render={<h3 />}>{recurrence.name}</DrawerHeader.Title>
        <DrawerHeader.Value tone={getRecurrenceValueTone(recurrence)}>
          {formatOptionalMoney(recurrence.currentAmount)}
        </DrawerHeader.Value>
        <DrawerHeader.Meta>
          <DrawerHeader.Context>{recurrence.direction === "CREDIT" ? "Receita" : "Despesa"}</DrawerHeader.Context>
          <DrawerHeader.Badge>
            {recurrence.isArchived ? (
              <ArchivedBadge feminine size="sm" />
            ) : (
              <RecurrenceStatusPill item={recurrence} />
            )}
          </DrawerHeader.Badge>
        </DrawerHeader.Meta>
      </DrawerHeader>

      <EntityDrawer.Details>
        <EntityDrawer.Detail label="Frequência">{formatRecurrenceFrequency(recurrence)}</EntityDrawer.Detail>
        <EntityDrawer.Detail label="Vencimento">{formatRecurrenceDue(recurrence)}</EntityDrawer.Detail>
        {recurrence.nextDueDate && !recurrence.isArchived && (
          <EntityDrawer.Detail label="Próximo vencimento">{formatCivilDate(recurrence.nextDueDate)}</EntityDrawer.Detail>
        )}
      </EntityDrawer.Details>

      <EntityDrawer.Links>
        <RecurrencePaymentMethodLink paymentMethod={recurrence.paymentMethod} />
        {recurrence.category && (
          <EntityDrawer.Link
            media={<EntityAvatar {...recurrence.category} />}
            label="Categoria"
            name={`${recurrence.category.parentName} › ${recurrence.category.name}`}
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

      <ConfirmDialogDesktop copy={ARCHIVE_RECURRENCE_DIALOG} {...archiveContext} />
      <ConfirmDialogDesktop copy={RESTORE_RECURRENCE_DIALOG} {...restoreContext} />
      {children}
    </SideDrawer>
  );
}
