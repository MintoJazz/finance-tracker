"use client";

import { useGlobalActions } from "@/components/global-actions";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group";
import { Loader2, Search } from "lucide-react";
import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { ARCHIVE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WalletList } from "@/features/wallets-overview/blocks/wallet-list";
import { WALLETS_OVERVIEW_COMMANDS } from "@/features/wallets-overview/commands/overview";
import type { WalletsOverviewMobileProps } from "../types";

export default function WalletsOverviewViewMobile({
    items,
    total,
    hasMore,
    isLoadingMore,
    sentinelRef,
    listCommandContext,
    overviewCommandContext,
    filterContext,
    archiveContext,
}: WalletsOverviewMobileProps) {
    const { searchProps } = filterContext;

    useGlobalActions(WALLETS_OVERVIEW_COMMANDS, { context: overviewCommandContext });

    return (
        <div className="flex w-full flex-col gap-3 py-4 pb-12">
            <div className="flex flex-col gap-2.5 px-4">
                <InputGroup className="w-full">
                    <InputGroupAddon>
                        <Search className="size-4 text-muted-foreground" />
                    </InputGroupAddon>
                    <InputGroupInput
                        {...searchProps}
                        placeholder="Buscar por nome"
                    />
                </InputGroup>
            </div>

            <div className="flex items-center justify-between gap-2 px-4">
                <div className="text-sm text-muted-foreground tabular-nums">
                    {items.length} de {total}
                </div>
            </div>

            <WalletList
                data={items}
                commandContext={listCommandContext}
            />

            {hasMore && (
                <div
                    ref={sentinelRef}
                    className="flex w-full items-center justify-center py-4 px-4"
                >
                    {isLoadingMore && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Loader2 className="size-4 animate-spin text-primary" />
                            <span>Carregando mais carteiras...</span>
                        </div>
                    )}
                </div>
            )}

            {!hasMore && items.length > 0 && (
                <p className="text-center text-xs text-muted-foreground py-2 px-4">
                    Todas as carteiras foram carregadas
                </p>
            )}

            <ConfirmDialogMobile copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
        </div>
    );
}