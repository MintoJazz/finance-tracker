"use client";

import { ArchivedBadge } from "@/components/archived/archived-badge";
import BalanceAvatar from "@/components/balance-avatar";
import { DrawerHeader, EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import { formatMoney } from "@/lib/formatters";
import type { ActionInput } from "@/types/actions.types";

interface Props<TContext> {
  /** `null`: gaveta fechada, sem item. */
  card: CardSummary | null;
  onClose: () => void;
  actions: ActionInput<TContext>;
  context: TContext | undefined;
}

/** Cabeçalho com o disponível; o resumo complementa com usado × limite total. */
export function CardDrawer<TContext>({ card, onClose, actions, context }: Props<TContext>) {
  return (
    <EntityDrawer
      open={card !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      trigger={null}
    >
            {card && (
                <>
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <BalanceAvatar name={card.name} isArchived={card.isArchived} size="2xl" />
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>{card.name}</DrawerHeader.Title>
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
                    </EntityDrawer.Details>
                </>
            )}
            <EntityDrawer.Actions actions={actions} context={context} />
            <EntityDrawer.DangerActions actions={actions} context={context} />
        </EntityDrawer>
    );
}

