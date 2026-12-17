"use client";

import { useState } from "react";
import { ErrorView } from "@/components/error-view";
import { SearchInput } from "@/components/search-input";
import type {
  MovementListItem,
  MovementTypeOption,
} from "@/domain/movements/models/movement-list-item.schema";
import type { Action } from "@/types/actions.types";
import { FilterButton } from "../../components/filter-button";
import { MovementFilter } from "../../components/movement-filter";
import { ReversedToggle } from "../../components/reversed-toggle";
import { StatementHeader } from "../../components/statement-header";
import { StatementList } from "../../components/statement-list";
import { MovementFilterDrawer } from "../movement-filter-drawer";
import { StatementItemDrawer, type StatementItemContext } from "../statement-item-drawer";
import type { StatementSectionProps } from "./types";

interface Props<TContext extends object> extends StatementSectionProps {
  title: string;
  items: MovementListItem[];
  total: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef?: (node: HTMLDivElement | null) => void;
  typeOptions: MovementTypeOption[];
  filterDrawer: { title: string; description: string };
  withDateRange?: boolean;
  /** Sem ela, a linha não é selecionável. */
  itemDrawer?: { actions: Action<StatementItemContext<TContext>>[]; context: TContext };
}

/** Lançamentos no mobile: cabeçalho, busca, lista e as gavetas de filtro e de item. */
export function StatementSectionMobile<TContext extends object = object>({
  title,
  items,
  total,
  hasMore,
  isLoadingMore,
  sentinelRef,
  typeOptions,
  filterDrawer,
  withDateRange = false,
  itemDrawer,
  filters,
  activeFilterCount,
  onApplyFilters,
  onClearFilters,
  isLoading,
  error,
}: Props<TContext>) {
  const [activeItem, setActiveItem] = useState<MovementListItem | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  return (
    <>
      <div className="flex flex-col gap-2.5 pt-1">
        <StatementHeader
          title={title}
          total={total}
          action={
            <ReversedToggle
              pressed={Boolean(filters.includeReversed)}
              onPressedChange={(pressed) => onApplyFilters({ includeReversed: pressed })}
              className="text-xs h-8 px-2.5 gap-1.5 border-border/80"
            >
              <span>Estornadas</span>
            </ReversedToggle>
          }
        />
        <div className="px-4 w-full mb-1">
          <SearchInput
            value={filters.q}
            onChange={(q) => onApplyFilters({ q })}
            placeholder="Ex: Salário, Mercado..."
          >
            <div className="h-3.5 w-px bg-border/70" />
            <FilterButton
              activeCount={activeFilterCount}
              onClick={() => setIsFilterDrawerOpen(true)}
              aria-label="Filtrar movimentações"
            />
          </SearchInput>
        </div>

        {error ? (
          <div className="px-4">
            <ErrorView title="Erro ao carregar movimentações" error={error} />
          </div>
        ) : (
          <>
            <StatementList
              items={items}
              isLoading={isLoading}
              isLoadingMore={isLoadingMore}
              hasMore={hasMore}
              sentinelRef={sentinelRef}
              hasFilters={activeFilterCount > 0}
              onClearFilters={onClearFilters}
              onSelectItem={itemDrawer ? setActiveItem : undefined}
            />
            {itemDrawer && (
              <StatementItemDrawer
                item={activeItem}
                open={Boolean(activeItem)}
                onOpenChange={(open) => {
                  if (!open) setActiveItem(null);
                }}
                actions={itemDrawer.actions}
                context={itemDrawer.context}
              />
            )}
          </>
        )}
      </div>

      <MovementFilterDrawer
        open={isFilterDrawerOpen}
        onOpenChange={setIsFilterDrawerOpen}
        filters={filters}
        typeOptions={typeOptions}
        onApply={onApplyFilters}
        onClear={onClearFilters}
        title={filterDrawer.title}
        description={filterDrawer.description}
      >
        <MovementFilter.Direction />
        {withDateRange && <MovementFilter.DateRange />}
        <MovementFilter.Types />
      </MovementFilterDrawer>
    </>
  );
}
