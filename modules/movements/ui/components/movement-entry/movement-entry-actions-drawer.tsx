"use client";

import * as React from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import { MovementEntry } from "@/modules/movements/models/movement-entry.schema";
import {
    EntityHeader,
    EntityHeaderMedia,
    EntityHeaderContent,
    EntityHeaderTitle,
    EntityHeaderDescription,
} from "@/components/entity-header";
import { MovementEntryAvatar } from "./movement-entry-avatar";
import { MovementEntryAmount } from "./movement-entry-amount";
import { formatDate } from "@/lib/formatters";
import {
    MOVEMENT_ENTRY_ACTIONS,
    type MovementEntryActionContext,
} from "../../menu-actions";

export { MOVEMENT_ENTRY_ACTIONS, type MovementEntryActionContext };

export interface MovementEntryActionsDrawerProps {
    entry?: MovementEntry | null;
    context?: MovementEntryActionContext;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

export function MovementEntryActionsDrawer({
    entry,
    context,
    open,
    onOpenChange,
    trigger,
}: MovementEntryActionsDrawerProps) {
    const itemContext = React.useMemo(
        () => (entry ? { ...context, item: entry } : undefined),
        [entry, context]
    );

    return (
        <ActionsDrawer
            open={open}
            onOpenChange={onOpenChange}
            actions={itemContext ? MOVEMENT_ENTRY_ACTIONS : []}
            context={itemContext}
            trigger={trigger}
            header={
                entry ? (
                    <EntityHeader>
                        <EntityHeaderMedia>
                            <MovementEntryAvatar entry={entry} size="md" />
                        </EntityHeaderMedia>
                        <EntityHeaderContent>
                            <EntityHeaderTitle>{entry.description}</EntityHeaderTitle>
                            <EntityHeaderDescription className="flex items-center gap-3 mt-0.5">
                                <MovementEntryAmount entry={entry} scope="WALLET" />
                                <span>{formatDate(new Date(entry.date))}</span>
                                {entry.isReversed && <span>Estornada</span>}
                            </EntityHeaderDescription>
                        </EntityHeaderContent>
                    </EntityHeader>
                ) : null
            }
        />
    );
}

export default MovementEntryActionsDrawer;
