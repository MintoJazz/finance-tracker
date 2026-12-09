"use client";

import * as React from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import type { CardSummary } from "@/modules/cards/models/card.schema";
import {
    CARD_LIST_ACTIONS,
    type CardActionContext,
    type CardItemAction,
} from "../../menu-actions";
import { CardActionsDrawerHeader } from "./header";

export interface CardActionsDrawerProps {
    card?: CardSummary | null;
    context?: CardActionContext;
    actions?: CardItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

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
        <ActionsDrawer
            open={open}
            onOpenChange={onOpenChange}
            actions={itemContext ? actions : []}
            context={itemContext}
            trigger={trigger}
            header={card ? <CardActionsDrawerHeader card={card} /> : null}
        />
    );
}

export default CardActionsDrawer;
export * from "../../menu-actions";
export * from "./header";
