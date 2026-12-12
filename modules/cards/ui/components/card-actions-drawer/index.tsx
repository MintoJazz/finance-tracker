"use client";

import * as React from "react";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import BalanceAvatar from "@/components/balance-avatar";
import { DrawerHeader, EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { formatMoney } from "@/lib/formatters";
import type { CardSummary } from "@/modules/cards/models/card.schema";
import {
    CARD_LIST_ACTIONS,
    type CardActionContext,
    type CardItemAction,
} from "../../menu-actions";

export interface CardActionsDrawerProps {
    card?: CardSummary | null;
    context?: CardActionContext;
    actions?: CardItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

/** Cabeçalho com o disponível; o resumo complementa com usado × limite total. */
export function CardActionsDrawer({
    card,
    context,
    actions = CARD_LIST_ACTIONS,
    open,
    onOpenChange,
    trigger,
}: CardActionsDrawerProps) {
    const itemContext = React.useMemo(
        () => (card && context ? { ...context, item: card } : undefined),
        [card, context]
    );

    return (
        <EntityDrawer open={open} onOpenChange={onOpenChange} trigger={trigger}>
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
            <EntityDrawer.Actions actions={actions} context={itemContext} />
            <EntityDrawer.DangerActions actions={actions} context={itemContext} />
        </EntityDrawer>
    );
}

export default CardActionsDrawer;
export * from "../../menu-actions";
