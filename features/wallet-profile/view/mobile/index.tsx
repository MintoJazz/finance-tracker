"use client";

import { Eye, EyeOff, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Toggle } from "@/components/ui/toggle";
import { ErrorView } from "@/components/error-view";
import { InputGroupButton } from "@/components/ui/input-group";
import { useGlobalActions } from "@/components/global-actions";
import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { ARCHIVE_WALLET_DIALOG, RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WalletProfileCard } from "@/features/wallet-profile/blocks/wallet-profile-card";
import { WALLET_PROFILE_COMMANDS } from "@/features/wallet-profile/commands/profile";
import {
    MovementFilter,
    MovementFilterDrawer,
    StatementItemActionsDrawer,
    StatementList,
    WalletMovementSearch,
} from "@/modules/movements/ui";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { WalletProfileMobileProps } from "../types";
import { useState } from "react";

export default function WalletProfileViewMobile({
    profile,
    commandContext,
    archiveContext,
    restoreContext,
    items,
    typeOptions,
    total,
    hasMore,
    isLoadingMovements,
    isLoadingMore,
    movementsError,
    sentinelRef,
    movementActionContext,
    filters,
    activeFilterCount,
    applyFilters,
    clearFilters,
    isFilterDrawerOpen,
    setIsFilterDrawerOpen,
}: WalletProfileMobileProps) {
    useGlobalActions(WALLET_PROFILE_COMMANDS, { context: commandContext });
    const [activeItem, setActiveItem] = useState<MovementListItem | null>(null);

    return (
        <div className="flex w-full flex-col gap-4 pb-12">
            {/* 2. Card Unificado do Perfil: com padding lateral próprio */}
            <div className="w-full">
                <WalletProfileCard profile={profile} className="rounded-t-none border-0 shadow-none pb-2" />
            </div>

            {/* 3. Seção Extrato de Movimentações: Título com padding e lista full-bleed */}
            <div className="flex flex-col gap-2.5 pt-1">
                <div className="flex items-center justify-between px-4">
                    <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold tracking-tight text-foreground">
                            Movimentações
                        </h2>
                        <Badge variant="outline" className="tabular-nums text-xs">
                            {total}
                        </Badge>
                    </div>
                    <Toggle
                        size="sm"
                        variant="outline"
                        pressed={Boolean(filters.includeReversed)}
                        onPressedChange={(pressed) => applyFilters({ includeReversed: pressed })}
                        className="text-xs h-8 px-2.5 gap-1.5 border-border/80"
                        aria-label="Incluir movimentações estornadas"
                    >
                        {filters.includeReversed ? (
                            <Eye className="size-3.5" />
                        ) : (
                            <EyeOff className="size-3.5 text-muted-foreground" />
                        )}
                        <span>Estornadas</span>
                    </Toggle>
                </div>
                <div className="px-4 w-full mb-1">
                    <WalletMovementSearch
                        value={filters.q}
                        onChange={(q: string | undefined) => applyFilters({ q })}
                    >
                        <div className="h-3.5 w-px bg-border/70" />
                        <InputGroupButton
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setIsFilterDrawerOpen(true)}
                            className="h-6 gap-1 px-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-accent/60"
                            aria-label="Filtrar movimentações"
                        >
                            <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                            <span>Filtros</span>
                            {activeFilterCount > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="h-4 min-w-4 px-1 text-[10px] font-bold"
                                >
                                    {activeFilterCount}
                                </Badge>
                            )}
                        </InputGroupButton>
                    </WalletMovementSearch>
                </div>

                {/* Exibição condicional de erro ou lista full-bleed */}
                {movementsError ? (
                    <div className="px-4">
                        <ErrorView
                            title="Erro ao carregar movimentações"
                            error={movementsError}
                        />
                    </div>
                ) : (
                    <>
                        <StatementList
                            items={items}
                            isLoading={isLoadingMovements}
                            isLoadingMore={isLoadingMore}
                            hasMore={hasMore}
                            sentinelRef={sentinelRef}
                            hasFilters={activeFilterCount > 0}
                            onClearFilters={clearFilters}
                            onSelectItem={setActiveItem}
                        />
                        <StatementItemActionsDrawer
                            item={activeItem}
                            open={Boolean(activeItem)}
                            onOpenChange={(open) => {
                                if (!open) setActiveItem(null);
                            }}
                            context={movementActionContext}
                        />
                    </>
                )}
            </div>

            {/* Drawer de Filtros Mobile */}
            <MovementFilterDrawer
                open={isFilterDrawerOpen}
                onOpenChange={setIsFilterDrawerOpen}
                filters={filters}
                typeOptions={typeOptions}
                onApply={applyFilters}
                onClear={clearFilters}
                title="Filtros do Extrato"
                description="Filtre as movimentações por período, tipo e direção."
            >
                <MovementFilter.Direction />
                <MovementFilter.DateRange />
                <MovementFilter.Types />
            </MovementFilterDrawer>

            <ConfirmDialogMobile copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
            <ConfirmDialogMobile copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
        </div>
    );
}