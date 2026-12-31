"use client";

import * as React from "react";
import { EntityDrawer } from "@/components/entity-drawer";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { Action } from "@/types/actions.types";
import { CycleItemDetails } from "./details";

export interface CycleItemActionsDrawerProps<TContext = unknown> {
    item: CycleListItem | null;
    /** Ações por ciclo, de quem usa a lista. Sem ações, a gaveta mostra só o resumo. */
    actions?: Action<{ item: CycleListItem } & TContext>[];
    context?: TContext;
    /** Rótulo do valor principal no vocabulário de quem usa (ex.: "Valor previsto"). */
    amountLabel?: string;
    onOpenChange: (open: boolean) => void;
}

/** Gaveta do ciclo tocado na lista (mobile). */
export function CycleItemActionsDrawer<TContext = unknown>({
    item,
    actions = [],
    context,
    amountLabel = "Valor",
    onOpenChange,
}: CycleItemActionsDrawerProps<TContext>) {
    const itemContext = React.useMemo(
        () => (item ? ({ ...context, item } as { item: CycleListItem } & TContext) : undefined),
        [item, context]
    );

    return (
        <EntityDrawer open={Boolean(item)} onOpenChange={onOpenChange} trigger={null}>
            {item && <CycleItemDetails item={item} amountLabel={amountLabel} />}
            <EntityDrawer.Actions actions={actions} context={itemContext} />
            <EntityDrawer.DangerActions actions={actions} context={itemContext} />
        </EntityDrawer>
    );
}
