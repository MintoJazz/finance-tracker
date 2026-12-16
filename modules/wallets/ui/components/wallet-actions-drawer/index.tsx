"use client";

import * as React from "react";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import BalanceAvatar from "@/components/balance-avatar";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import {
    WALLET_LIST_ACTIONS,
    type WalletActionContext,
    type WalletItemAction,
} from "../../menu-actions";

export interface WalletActionsDrawerProps {
    wallet?: WalletSummary | null;
    context?: WalletActionContext;
    actions?: WalletItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

/** Saldo positivo em verde, negativo em vermelho; arquivada sem destaque. */
function walletValueTone(wallet: WalletSummary): DrawerHeaderValueTone {
    if (wallet.isArchived) return "muted";
    if (wallet.amount > 0) return "success";
    if (wallet.amount < 0) return "danger";
    return "neutral";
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
        <EntityDrawer open={open} onOpenChange={onOpenChange} trigger={trigger}>
            {wallet && (
                <>
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <BalanceAvatar name={wallet.name} isArchived={wallet.isArchived} size="2xl" />
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>{wallet.name}</DrawerHeader.Title>
                        <DrawerHeader.Value tone={walletValueTone(wallet)}>
                            {formatMoney(wallet.amount)}
                        </DrawerHeader.Value>
                        <DrawerHeader.Meta>
                            <DrawerHeader.Context>Carteira</DrawerHeader.Context>
                            {wallet.isArchived && (
                                <DrawerHeader.Badge>
                                    <ArchivedBadge feminine size="sm" />
                                </DrawerHeader.Badge>
                            )}
                        </DrawerHeader.Meta>
                    </DrawerHeader>

                    {/* O saldo já está no cabeçalho; na lista a atividade é relativa, aqui é a data exata. */}
                    <EntityDrawer.Details>
                        <EntityDrawer.Detail label="Última atividade">
                            {wallet.lastActivityAt ? formatCivilDate(wallet.lastActivityAt) : "—"}
                        </EntityDrawer.Detail>
                    </EntityDrawer.Details>
                </>
            )}
            <EntityDrawer.Actions actions={actions} context={itemContext} />
            <EntityDrawer.DangerActions actions={actions} context={itemContext} />
        </EntityDrawer>
    );
}

export default WalletActionsDrawer;
export * from "../../menu-actions";
