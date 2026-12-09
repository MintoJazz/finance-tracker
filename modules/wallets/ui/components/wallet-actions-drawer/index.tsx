"use client";

import * as React from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import type { WalletSummary } from "@/modules/wallets/models/wallet.schema";
import {
    WALLET_LIST_ACTIONS,
    type WalletActionContext,
    type WalletItemAction,
} from "../../menu-actions";
import { WalletActionsDrawerHeader } from "./header";

export interface WalletActionsDrawerProps {
    wallet?: WalletSummary | null;
    context?: WalletActionContext;
    actions?: WalletItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

export function WalletActionsDrawer({
    wallet,
    context,
    actions = WALLET_LIST_ACTIONS,
    open,
    onOpenChange,
    trigger,
}: WalletActionsDrawerProps) {
    const itemContext = React.useMemo(
        () => (wallet && context ? { ...context, item: wallet } : undefined),
        [wallet, context]
    );

    return (
        <ActionsDrawer
            open={open}
            onOpenChange={onOpenChange}
            actions={itemContext ? actions : []}
            context={itemContext}
            trigger={trigger}
            header={
                wallet ? <WalletActionsDrawerHeader wallet={wallet} /> : null
            }
        />
    );
}

export default WalletActionsDrawer;
export * from "../../menu-actions";
export * from "./header";
