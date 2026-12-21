"use client";

import * as React from "react";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import {
    formatRecurrenceDue,
    formatRecurrenceFrequency,
} from "@/domain/recurrences/ui/themes/recurrence";
import {
    RECURRENCE_LIST_ACTIONS,
    type RecurrenceActionContext,
    type RecurrenceItemAction,
} from "@/modules/recurrences/ui/menu-actions";
import { RecurrenceAvatar } from "@/domain/recurrences/ui/components/recurrence-avatar";
import { RecurrenceStatusPill } from "@/domain/recurrences/ui/components/recurrence-status-badge";

export interface RecurrenceActionsDrawerProps {
    recurrence?: RecurrenceSummary | null;
    context?: RecurrenceActionContext;
    actions?: RecurrenceItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

/** Receita em verde, despesa em vermelho; inativa sem destaque. */
export function recurrenceValueTone(recurrence: RecurrenceSummary): DrawerHeaderValueTone {
    if (!recurrence.isActive) return "muted";
    return recurrence.direction === "CREDIT" ? "success" : "danger";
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
                        <EntityDrawer.Detail label="Frequência">{formatRecurrenceFrequency(recurrence)}</EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Vencimento">{formatRecurrenceDue(recurrence)}</EntityDrawer.Detail>
                        {recurrence.nextDueDate && (
                            <EntityDrawer.Detail label="Próximo vencimento">
                                {formatCivilDate(recurrence.nextDueDate)}
                            </EntityDrawer.Detail>
                        )}
                        {recurrence.category && (
                            <EntityDrawer.Detail label="Categoria">
                                {`${recurrence.category.parentName} › ${recurrence.category.name}`}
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
export * from "@/modules/recurrences/ui/menu-actions";
