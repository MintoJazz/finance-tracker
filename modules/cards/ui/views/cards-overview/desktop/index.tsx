"use client";

import { useGlobalActions } from "@/components/global-actions";
import { Search } from "lucide-react";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group";
import CardTable from "../../../components/card-table";
import { CARD_OVERVIEW_ACTIONS } from "../../../menu-actions";
import { CardOverviewProps } from "../types";
import { ArchiveCardModalViewDesktop } from "../../archive-card-modal";

export default function CardsOverviewViewDesktop({
    data,
    actionsMenuContext,
    filterContext,
    onAddClick,
    paginationContext,
    archiveContext,
}: CardOverviewProps) {
    const { searchProps } = filterContext;

    useGlobalActions(CARD_OVERVIEW_ACTIONS, {
        context: { onCreate: onAddClick },
    });

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 md:p-8">
            <header className="flex items-center justify-between gap-3">
                <InputGroup>
                    <InputGroupAddon>
                        <Search />
                    </InputGroupAddon>
                    <InputGroupInput
                        {...searchProps}
                        placeholder="Buscar por nome"
                    />
                </InputGroup>
            </header>

            <CardTable
                {...paginationContext}
                data={data}
                actionContext={actionsMenuContext}
            />

            <p className="text-xs text-muted-foreground">
                Mostrando {data.data.length} de {data.total} cartões
            </p>

            <ArchiveCardModalViewDesktop {...archiveContext} />
        </div>
    );
}