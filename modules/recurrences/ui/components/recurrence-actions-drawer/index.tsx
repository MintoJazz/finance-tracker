"use client";

import * as React from "react";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import type { RecurrenceListItem } from "@/modules/recurrences/models/schemas/recurrence-item.schema";
import {
    formatRecurrenceDue,
    formatRecurrenceFrequency,
} from "@/modules/recurrences/ui/themes/recurrence.themes";
import {
    RECURRENCE_LIST_ACTIONS,
    type RecurrenceActionContext,
    type RecurrenceItemAction,
} from "../../menu-actions";
import { RecurrenceAvatar } from "../recurrence-avatar";
import { RecurrenceStatusPill } from "../recurrence-status-badge";

export interface RecurrenceActionsDrawerProps {
    recurrence?: RecurrenceListItem | null;
    context?: RecurrenceActionContext;
    actions?: RecurrenceItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

/** Receita em verde, despesa em vermelho; inativa sem destaque. */
export function recurrenceValueTone(recurrence: RecurrenceListItem): DrawerHeaderValueTone {
    if (!recurrence.isActive) return "muted";
    return recurrence.direction === "CREDIT" ? "success" : "danger";
}

function categoryLabel(category: RecurrenceListItem["category"]): string {
    if (!category) return "Sem categoria";
    return category.parentName ? `${category.parentName} › ${category.name}` : category.name;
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
        () => (recurrence && context ? { ...context, item: recurrence } : undefined),
        [recurrence, context]
    );

    return (
        <EntityDrawer open={open} onOpenChange={onOpenChange} trigger={trigger}>
            {recurrence && (
                <>
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <RecurrenceAvatar item={recurrence} size="xl" />
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>{recurrence.name}</DrawerHeader.Title>
                        <DrawerHeader.Value tone={recurrenceValueTone(recurrence)}>
                            {formatMoney(recurrence.currentAmount)}
                        </DrawerHeader.Value>
                        <DrawerHeader.Meta>
                            <DrawerHeader.Context>
                                {formatRecurrenceFrequency(recurrence)} · {formatRecurrenceDue(recurrence)}
                            </DrawerHeader.Context>
                            <DrawerHeader.Badge>
                                <RecurrenceStatusPill item={recurrence} />
                            </DrawerHeader.Badge>
                        </DrawerHeader.Meta>
                    </DrawerHeader>

                    <EntityDrawer.Details>
                        <EntityDrawer.Detail label="Categoria">{categoryLabel(recurrence.category)}</EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Frequência">{formatRecurrenceFrequency(recurrence)}</EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Vencimento">{formatRecurrenceDue(recurrence)}</EntityDrawer.Detail>
                        {recurrence.nextDueDate && (
                            <EntityDrawer.Detail label="Próximo vencimento">
                                {formatCivilDate(recurrence.nextDueDate)}
                            </EntityDrawer.Detail>
                        )}
                    </EntityDrawer.Details>
                </>
            )}
            <EntityDrawer.Actions actions={actions} context={itemContext} />
            <EntityDrawer.DangerActions actions={actions} context={itemContext} />
        </EntityDrawer>
    );
}

export default RecurrenceActionsDrawer;
export * from "../../menu-actions";
