"use client";

import * as React from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import type { RecurrenceListItem } from "@/modules/recurrences/models/schemas/recurrence-item.schema";
import {
    RECURRENCE_LIST_ACTIONS,
    type RecurrenceActionContext,
    type RecurrenceItemAction,
} from "../../menu-actions";
import { RecurrenceActionsDrawerHeader } from "./header";

export interface RecurrenceActionsDrawerProps {
    recurrence?: RecurrenceListItem | null;
    context?: RecurrenceActionContext;
    actions?: RecurrenceItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

export function RecurrenceActionsDrawer({
    recurrence,
    context,
    actions = RECURRENCE_LIST_ACTIONS,
    open,
    onOpenChange,
    trigger = null,
}: RecurrenceActionsDrawerProps) {
    const itemContext = React.useMemo(
        () =>
            recurrence && context
                ? { ...context, item: recurrence }
                : undefined,
        [recurrence, context]
    );

    return (
        <ActionsDrawer
            open={open}
            onOpenChange={onOpenChange}
            actions={itemContext ? actions : []}
            context={itemContext}
            trigger={trigger}
            header={
                recurrence ? (
                    <RecurrenceActionsDrawerHeader recurrence={recurrence} />
                ) : null
            }
        />
    );
}

export default RecurrenceActionsDrawer;
export * from "../../menu-actions";
export * from "./header";
