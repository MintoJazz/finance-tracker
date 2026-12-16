"use client";

import { X } from "lucide-react";
import { ErrorView } from "@/components/error-view";
import { Button } from "@/components/ui/button";
import { ReversedToggle } from "@/features/wallet-profile/components/reversed-toggle";
import {
  MovementFilter,
  STATEMENT_ITEM_ACTIONS,
  StatementTable,
  WalletMovementSearch,
} from "@/modules/movements/ui";
import type { StatementDesktopSlice } from "./types";

interface Props {
  statement: StatementDesktopSlice;
}

/** Coluna principal do extrato: busca, estornadas e tabela. */
export function WalletStatementDesktop({ statement }: Props) {
  const { filters, applyFilters } = statement;

  return (
    <main className="min-w-0 w-full flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5 w-full mb-1">
        <WalletMovementSearch
          value={filters.q}
          onChange={(q: string | undefined) => applyFilters({ q })}
          className="flex-1"
        />
        <ReversedToggle
          pressed={Boolean(filters.includeReversed)}
          onPressedChange={(pressed) => applyFilters({ includeReversed: pressed })}
          className="text-xs gap-1.5 shrink-0"
        >
          Incluir estornadas
        </ReversedToggle>
      </div>
      {statement.error ? (
        <ErrorView title="Erro ao carregar movimentações" error={statement.error} />
      ) : (
        <StatementTable
          data={statement.data}
          isLoading={statement.isLoading}
          hasFilters={statement.activeFilterCount > 0}
          onClearFilters={statement.clearFilters}
          paginationContext={statement.paginationContext}
          rowActions={STATEMENT_ITEM_ACTIONS}
          actionContext={statement.actionContext}
          loadingMessage="Atualizando extrato..."
        />
      )}
    </main>
  );
}

/** Filtros do extrato. No desktop ficam dentro do card do perfil, por isso são uma peça à parte. */
export function WalletStatementFiltersDesktop({ statement }: Props) {
  return (
    <>
      <div className="border-t border-border/40 mx-4 sm:mx-4.5" />

      <div className="px-4 sm:px-4.5 pb-4 pt-3 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Filtros
          </span>
          {statement.activeFilterCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={statement.clearFilters}
              className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 -mr-1"
            >
              <X className="size-3" />
              Limpar filtros
            </Button>
          )}
        </div>
        <MovementFilter
          values={statement.filters}
          onChange={statement.applyFilters}
          onReset={statement.clearFilters}
          typeOptions={statement.typeOptions}
        >
          <MovementFilter.Direction />
          <MovementFilter.DateRange />
          <MovementFilter.Types />
        </MovementFilter>
      </div>
    </>
  );
}
