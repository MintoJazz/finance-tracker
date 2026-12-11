"use client";

import * as React from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import {
    EntityHeader,
    EntityHeaderMedia,
    EntityHeaderContent,
    EntityHeaderTitle,
    EntityHeaderDescription,
} from "@/components/entity-header";
import { formatCivilDate } from "@/lib/formatters";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { STATEMENT_ITEM_ACTIONS, type StatementItemActionContext } from "../../menu-actions";
import { StatementItemAvatar } from "./statement-item-avatar";
import { StatementItemAmount } from "./statement-item-amount";

export interface StatementItemActionsDrawerProps {
    item?: MovementListItem | null;
    context?: StatementItemActionContext;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

export function StatementItemActionsDrawer({
    item,
    context,
    open,
    onOpenChange,
    trigger,
}: StatementItemActionsDrawerProps) {
    const itemContext = React.useMemo(
        () => (item ? { ...context, item } : undefined),
        [item, context]
    );

    return (
        <ActionsDrawer
            open={open}
            onOpenChange={onOpenChange}
            actions={itemContext ? STATEMENT_ITEM_ACTIONS : []}
            context={itemContext}
            trigger={trigger}
            header={
                item ? (
                    <EntityHeader>
                        <EntityHeaderMedia>
                            <StatementItemAvatar item={item} size="md" />
                        </EntityHeaderMedia>
                        <EntityHeaderContent>
                            <EntityHeaderTitle>{item.title}</EntityHeaderTitle>
                            <EntityHeaderDescription className="flex items-center gap-3 mt-0.5">
                                <StatementItemAmount item={item} />
                                <span>{formatCivilDate(item.date)}</span>
                                {item.isReversed && <span>Estornada</span>}
                            </EntityHeaderDescription>
                        </EntityHeaderContent>
                    </EntityHeader>
                ) : null
            }
        />
    );
}
