"use client";

import { DrawerActionBox } from "@/components/actions/drawer-action-box";
import { resolveActions } from "@/components/actions/resolve";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import BalanceAvatar from "@/components/balance-avatar";
import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { DrawerHeader, EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { SideDrawer } from "@/components/side-drawer";
import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import { ARCHIVE_CARD_DIALOG, RESTORE_CARD_DIALOG } from "@/domain/cards/ui/messages";
import { CARD_PANEL_COMMANDS } from "@/features/card-panel/commands/panel";
import { useCardPanel } from "@/features/card-panel/hooks/use-card-panel";
import { formatInstant, formatMoney } from "@/lib/formatters";

interface Props {
  card: CardDetails;
  /** Drawer da rota filha (editar ou ajustar), que abre na frente deste. */
  children: React.ReactNode;
}

const runAction = (action: { onClick?: () => void | Promise<void> }) => void action.onClick?.();

/** Painel do cartão ao lado da lista. Só existe no desktop: no celular, a linha abre a gaveta. */
export function CardPanel({ card, children }: Props) {
  const { drawer, commandContext, archiveContext, restoreContext } = useCardPanel(card);
  const actions = resolveActions(CARD_PANEL_COMMANDS, commandContext);

  return (
    <SideDrawer
      isOpen={drawer.isOpen}
      onClose={drawer.onClose}
      onOpenChangeComplete={drawer.onOpenChangeComplete}
      title="Cartão"
    >
      <DrawerHeader>
        <DrawerHeader.Leading>
          <BalanceAvatar name={card.name} isArchived={card.isArchived} size="2xl" />
        </DrawerHeader.Leading>
        <DrawerHeader.Title render={<h3 />}>{card.name}</DrawerHeader.Title>
        <DrawerHeader.Value tone={card.isArchived ? "muted" : "neutral"}>
          {formatMoney(card.availableLimit)}
        </DrawerHeader.Value>
        <DrawerHeader.Meta>
          <DrawerHeader.Context>Disponível</DrawerHeader.Context>
          {card.isArchived && (
            <DrawerHeader.Badge>
              <ArchivedBadge size="sm" />
            </DrawerHeader.Badge>
          )}
        </DrawerHeader.Meta>
      </DrawerHeader>

      <EntityDrawer.Summary>
        <ProgressSummary
          start={{ label: "Usado", value: formatMoney(card.usedLimit) }}
          end={{ label: "Limite total", value: formatMoney(card.limit) }}
          percent={toPercent(card.usedLimit, card.limit)}
        />
      </EntityDrawer.Summary>

      <EntityDrawer.Details>
        <EntityDrawer.Detail label="Fechamento">Dia {card.closingDay}</EntityDrawer.Detail>
        <EntityDrawer.Detail label="Vencimento">Dia {card.dueDay}</EntityDrawer.Detail>
        <EntityDrawer.Detail label="Criado em">{formatInstant(card.createdAt)}</EntityDrawer.Detail>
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

      <ConfirmDialogDesktop copy={ARCHIVE_CARD_DIALOG} {...archiveContext} />
      <ConfirmDialogDesktop copy={RESTORE_CARD_DIALOG} {...restoreContext} />
      {children}
    </SideDrawer>
  );
}
