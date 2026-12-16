"use client";

import { useGlobalActions } from "@/components/global-actions";
import { Search } from "lucide-react";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group";
import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { ARCHIVE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WALLET_LIST_COMMANDS } from "@/features/wallets-overview/commands/list";
import { WALLETS_OVERVIEW_COMMANDS } from "@/features/wallets-overview/commands/overview";
import { WalletTable } from "@/features/wallets-overview/components/wallet-table";
import type { WalletsOverviewDesktopProps } from "../types";

export default function WalletsOverviewViewDesktop({
    data,
    listCommandContext,
    overviewCommandContext,
    filterContext,
    paginationContext,
    archiveContext,
}: WalletsOverviewDesktopProps) {
    const { searchProps } = filterContext;

    useGlobalActions(WALLETS_OVERVIEW_COMMANDS, { context: overviewCommandContext });

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 md:p-8">
            <header className="flex items-center justify-between gap-3">
                <InputGroup className="">
                    <InputGroupAddon>
                        <Search />
                    </InputGroupAddon>
                    <InputGroupInput
                        {...searchProps}
                        placeholder="Buscar por nome"
                    />
                </InputGroup>
            </header>

            <WalletTable
                {...paginationContext}
                data={data}
                actions={WALLET_LIST_COMMANDS}
                actionContext={listCommandContext}
            />

            <p className="text-xs text-muted-foreground">
                Mostrando {data.data.length} de {data.total} carteiras
            </p>

            <ConfirmDialogDesktop copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
        </div>
    );
}