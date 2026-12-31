"use client";

import * as React from "react";
import { EntityDrawer } from "@/components/entity-drawer";
import type { MovementListItem } from "@/domain/movements/models/movement-list-item.schema";
import type { Action } from "@/types/actions.types";
import { StatementItemDetails } from "./details";

/** O que cada ação do item recebe: o contexto de quem usa a gaveta mais o próprio item. */
export type StatementItemContext<TContext> = TContext & { item: MovementListItem };

export interface StatementItemDrawerProps<TContext extends object> {
    item?: MovementListItem | null;
    actions: Action<StatementItemContext<TContext>>[];
    context: TContext;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

export function StatementItemDrawer<TContext extends object>({
    item,
    actions,
    context,
    open,
    onOpenChange,
}: StatementItemDrawerProps<TContext>) {
    const itemContext = React.useMemo(() => (item ? { ...context, item } : undefined), [item, context]);

    return (
        <EntityDrawer open={open} onOpenChange={onOpenChange}>
            {item && <StatementItemDetails item={item} />}
            <EntityDrawer.Actions actions={actions} context={itemContext} />
            <EntityDrawer.DangerActions actions={actions} context={itemContext} />
        </EntityDrawer>
    );
}
