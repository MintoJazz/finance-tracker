"use client";

import { useState } from "react";
import { ErrorView } from "@/components/error-view";
import { FilterButton } from "@/features/wallet-profile/components/filter-button";
import { ReversedToggle } from "@/features/wallet-profile/components/reversed-toggle";
import { StatementHeader } from "@/features/wallet-profile/components/statement-header";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import {
  MovementFilter,
  MovementFilterDrawer,
  StatementItemActionsDrawer,
  StatementList,
  WalletMovementSearch,
} from "@/modules/movements/ui";
import type { StatementMobileSlice } from "./types";

interface Props {
  statement: StatementMobileSlice;
}

export function WalletStatementMobile({ statement }: Props) {
  const [activeItem, setActiveItem] = useState<MovementListItem | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const { filters, applyFilters } = statement;

  return (
    <>
      <div className="flex flex-col gap-2.5 pt-1">
        <StatementHeader
          title="Movimentações"
          total={statement.total}
          action={
            <ReversedToggle
              pressed={Boolean(filters.includeReversed)}
              onPressedChange={(pressed) => applyFilters({ includeReversed: pressed })}
              className="text-xs h-8 px-2.5 gap-1.5 border-border/80"
            >
              <span>Estornadas</span>
            </ReversedToggle>
          }
        />
        <div className="px-4 w-full mb-1">
          <WalletMovementSearch
            value={filters.q}
            onChange={(q: string | undefined) => applyFilters({ q })}
          >
            <div className="h-3.5 w-px bg-border/70" />
            <FilterButton
              activeCount={statement.activeFilterCount}
              onClick={() => setIsFilterDrawerOpen(true)}
              aria-label="Filtrar movimentações"
            />
          </WalletMovementSearch>
        </div>

        {statement.error ? (
          <div className="px-4">
            <ErrorView title="Erro ao carregar movimentações" error={statement.error} />
          </div>
        ) : (
          <>
            <StatementList
              items={statement.items}
              isLoading={statement.isLoading}
              isLoadingMore={statement.isLoadingMore}
              hasMore={statement.hasMore}
              sentinelRef={statement.sentinelRef}
              hasFilters={statement.activeFilterCount > 0}
              onClearFilters={statement.clearFilters}
              onSelectItem={setActiveItem}
            />
            <StatementItemActionsDrawer
              item={activeItem}
              open={Boolean(activeItem)}
              onOpenChange={(open) => {
                if (!open) setActiveItem(null);
              }}
              context={statement.actionContext}
            />
          </>
        )}
      </div>

      <MovementFilterDrawer
        open={isFilterDrawerOpen}
        onOpenChange={setIsFilterDrawerOpen}
        filters={filters}
        typeOptions={statement.typeOptions}
        onApply={applyFilters}
        onClear={statement.clearFilters}
        title="Filtros do Extrato"
        description="Filtre as movimentações por período, tipo e direção."
      >
        <MovementFilter.Direction />
        <MovementFilter.DateRange />
        <MovementFilter.Types />
      </MovementFilterDrawer>
    </>
  );
}
