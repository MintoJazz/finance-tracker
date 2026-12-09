"use client";

import * as React from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import { WalletMovement } from "@/modules/movements/models/wallet-movement.schema";
import {
    MOVEMENT_LIST_ACTIONS,
    type MovementActionContext,
} from "../../menu-actions";
import { WalletMovementActionsDrawerHeader } from "./header";

export interface WalletMovementActionsDrawerProps {
    movement?: WalletMovement | null;
    context?: MovementActionContext;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

export function WalletMovementActionsDrawer({
    movement,
    context,
    open,
    onOpenChange,
    trigger,
}: WalletMovementActionsDrawerProps) {
    const itemContext = React.useMemo(
        () => (movement ? { ...context, item: movement } : undefined),
        [movement, context]
    );

    return (
        <ActionsDrawer
            open={open}
            onOpenChange={onOpenChange}
            actions={itemContext ? MOVEMENT_LIST_ACTIONS : []}
            context={itemContext}
            trigger={trigger}
            header={
                movement ? (
                    <WalletMovementActionsDrawerHeader movement={movement} />
                ) : null
            }
        />
    );
}

export default WalletMovementActionsDrawer;
export * from "../../menu-actions";
export * from "./header";
