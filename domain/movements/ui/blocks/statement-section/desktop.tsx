"use client";

import { ErrorView } from "@/components/error-view";
import { SearchInput } from "@/components/search-input";
import type { DataTableRowAction } from "@/components/data-table";
import type { MovementListItem } from "@/domain/movements/models/movement-list-item.schema";
import { cn } from "@/lib/utils";
import { ReversedToggle } from "../../components/reversed-toggle";
import {
  StatementTable,
  type StatementTablePaginationContext,
} from "../../components/statement-table";
import type { Page } from "@/types/pagination.types";
import type { StatementSectionProps } from "./types";

interface Props<TContext> extends StatementSectionProps {
  data: Page<MovementListItem> | null;
  paginationContext: StatementTablePaginationContext;
  actions?: DataTableRowAction<MovementListItem, TContext>[];
  actionContext?: TContext;
  header?: React.ReactNode;
  loadingMessage?: string;
  className?: string;
}

/** Coluna de lançamentos no desktop: busca, estornadas e tabela. */
export function StatementSectionDesktop<TContext = unknown>({
  data,
  paginationContext,
  actions,
  actionContext,
  header,
  loadingMessage,
  className,
  filters,
  activeFilterCount,
  onApplyFilters,
  onClearFilters,
  isLoading,
  error,
}: Props<TContext>) {
  return (
    <main className={cn("min-w-0 w-full flex flex-col gap-3.5", className)}>
      {header}
      <div className="flex items-center gap-2.5 w-full mb-1">
        <SearchInput
          value={filters.q}
          onChange={(q) => onApplyFilters({ q })}
          placeholder="Ex: Salário, Mercado..."
          className="flex-1"
        />
        <ReversedToggle
          pressed={Boolean(filters.includeReversed)}
          onPressedChange={(pressed) => onApplyFilters({ includeReversed: pressed })}
          className="text-xs gap-1.5 shrink-0"
        >
          Incluir estornadas
        </ReversedToggle>
      </div>
      {error ? (
        <ErrorView title="Erro ao carregar movimentações" error={error} />
      ) : (
        <StatementTable
          data={data}
          isLoading={isLoading}
          hasFilters={activeFilterCount > 0}
          onClearFilters={onClearFilters}
          paginationContext={paginationContext}
          rowActions={actions}
          actionContext={actionContext}
          loadingMessage={loadingMessage}
        />
      )}
    </main>
  );
}
