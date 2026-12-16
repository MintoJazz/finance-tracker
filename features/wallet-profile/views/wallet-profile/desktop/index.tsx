"use client";

import { Eye, EyeOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ErrorView } from "@/components/error-view";
import { useGlobalActions } from "@/components/global-actions";
import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { ARCHIVE_WALLET_DIALOG, RESTORE_WALLET_DIALOG } from "@/domain/wallets/ui/messages";
import { WalletProfileCard } from "@/features/wallet-profile/blocks/wallet-profile-card";
import { WALLET_PROFILE_COMMANDS } from "@/features/wallet-profile/commands/profile";
import {
    MovementFilter,
    STATEMENT_ITEM_ACTIONS,
    StatementTable,
    WalletMovementSearch,
} from "@/modules/movements/ui";
import { WalletProfileDesktopProps } from "../types";

export default function WalletProfileViewDesktop({
    profile,
    commandContext,
    archiveContext,
    restoreContext,
    movementsData,
    typeOptions,
    isLoadingMovements,
    movementsError,
    movementActionContext,
    filters,
    activeFilterCount,
    applyFilters,
    clearFilters,
    paginationContext,
}: WalletProfileDesktopProps) {
    useGlobalActions(WALLET_PROFILE_COMMANDS, { context: commandContext });

    return (
        <div className="w-full max-w-5xl lg:max-w-6xl mx-auto flex flex-col gap-5 p-4 md:p-6 lg:p-8 lg:py-2 min-w-0">
            {/* Layout de duas seções lado a lado: Extrato + Sticky Sidebar compacta */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] items-start gap-6 w-full min-w-0">
                {/* Coluna Esquerda: Extrato de Movimentações */}
                <main className="min-w-0 w-full flex flex-col gap-3.5">
                    <div className="flex items-center gap-2.5 w-full mb-1">
                        <WalletMovementSearch
                            value={filters.q}
                            onChange={(q: string | undefined) => applyFilters({ q })}
                            className="flex-1"
                        />
                        <Toggle
                            size="sm"
                            variant="outline"
                            pressed={Boolean(filters.includeReversed)}
                            onPressedChange={(pressed) => applyFilters({ includeReversed: pressed })}
                            className="text-xs gap-1.5 shrink-0"
                            aria-label="Incluir movimentações estornadas"
                        >
                            {filters.includeReversed ? (
                                <Eye className="size-3.5" />
                            ) : (
                                <EyeOff className="size-3.5 text-muted-foreground" />
                            )}
                            Incluir estornadas
                        </Toggle>
                    </div>
                    {movementsError ? (
                        <ErrorView
                            title="Erro ao carregar movimentações"
                            error={movementsError}
                        />
                    ) : (
                        <StatementTable
                            data={movementsData}
                            isLoading={isLoadingMovements}
                            hasFilters={activeFilterCount > 0}
                            onClearFilters={clearFilters}
                            paginationContext={paginationContext}
                            rowActions={STATEMENT_ITEM_ACTIONS}
                            actionContext={movementActionContext}
                            loadingMessage="Atualizando extrato..."
                        />
                    )}
                </main>

                {/* Coluna Direita: Sticky Sidebar */}
                <aside className="w-full flex flex-col gap-5 lg:sticky lg:top-6 min-w-0">
                    <WalletProfileCard profile={profile}>
                        <div className="border-t border-border/40 mx-4 sm:mx-4.5" />

                        <div className="px-4 sm:px-4.5 pb-4 pt-3 flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Filtros
                                </span>
                                {activeFilterCount > 0 && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={clearFilters}
                                        className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 -mr-1"
                                    >
                                        <X className="size-3" />
                                        Limpar filtros
                                    </Button>
                                )}
                            </div>
                            <MovementFilter
                                values={filters}
                                onChange={applyFilters}
                                onReset={clearFilters}
                                typeOptions={typeOptions}
                            >
                                <MovementFilter.Direction />
                                <MovementFilter.DateRange />
                                <MovementFilter.Types />
                            </MovementFilter>
                        </div>
                    </WalletProfileCard>
                </aside>
            </div>

            <ConfirmDialogDesktop copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
            <ConfirmDialogDesktop copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
        </div>
    );
}