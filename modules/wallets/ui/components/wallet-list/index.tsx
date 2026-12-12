"use client";

import { MobileList } from "@/components/mobile-list";
import { useState } from "react";
import { Page } from "@/types/pagination.types";
import { WalletSummary } from "@/modules/wallets/models/wallet.schema";
import {
    WalletActionContext,
    WalletActionsDrawer,
} from "../wallet-actions-drawer";
import WalletListItem from "./list-item";
import EmptyWalletList from "./empty";
import { cn } from "cn";

interface Props {
    data: Page<WalletSummary> | WalletSummary[];
    actionContext: WalletActionContext;
    className?: string;
}

export default function WalletList({ data, actionContext, className }: Props) {
    const items = Array.isArray(data) ? data : data.data;
    const [activeWallet, setActiveWallet] = useState<WalletSummary | null>(null);

    if (items.length === 0) {
        return (
            <div className={cn("px-4", className)}>
                <EmptyWalletList />
            </div>
        );
    }

    return (
        <MobileList className={className}>
            {items.map((wallet) => (
                <WalletListItem
                    key={wallet.id}
                    wallet={wallet}
                    onSelect={() => setActiveWallet(wallet)}
                />
            ))}

            <WalletActionsDrawer
                open={!!activeWallet}
                onOpenChange={(open) => {
                    if (!open) setActiveWallet(null);
                }}
                wallet={activeWallet}
                context={actionContext}
                trigger={null}
            />
        </MobileList>
    );
}