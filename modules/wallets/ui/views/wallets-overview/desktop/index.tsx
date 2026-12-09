"use client";

import { useGlobalActions } from "@/components/global-actions";
import { Search } from "lucide-react";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group";
import WalletTable from "../../../components/wallet-table";
import { WALLET_OVERVIEW_ACTIONS } from "../../../menu-actions";
import { WalletOverviewProps } from "../types";
import { ArchiveWalletModalViewDesktop } from "../../archive-wallet-modal";

export default function WalletsOverviewViewDesktop({
    data,
    actionsMenuContext,
    filterContext,
    onAddClick,
    paginationContext,
    archiveContext,
}: WalletOverviewProps) {
    const { searchProps } = filterContext;

    useGlobalActions(WALLET_OVERVIEW_ACTIONS, {
        context: { onCreate: onAddClick },
    });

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
                actionContext={actionsMenuContext}
            />

            <p className="text-xs text-muted-foreground">
                Mostrando {data.data.length} de {data.total} carteiras
            </p>

            <ArchiveWalletModalViewDesktop {...archiveContext} />
        </div>
    );
}