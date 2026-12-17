"use client";

import { StatementSectionDesktop } from "@/domain/movements/ui/blocks/statement-section/desktop";
import { StatementFilterPanel } from "@/domain/movements/ui/components/statement-filter-panel";
import { STATEMENT_ITEM_ACTIONS } from "@/features/wallet-profile/commands/statement";
import type { StatementDesktopSlice } from "./types";

interface Props {
  statement: StatementDesktopSlice;
}

/** Coluna principal do extrato. */
export function WalletStatementDesktop({ statement }: Props) {
  return (
    <StatementSectionDesktop
      data={statement.data}
      paginationContext={statement.paginationContext}
      actions={STATEMENT_ITEM_ACTIONS}
      actionContext={statement.actionContext}
      loadingMessage="Atualizando extrato..."
      filters={statement.filters}
      activeFilterCount={statement.activeFilterCount}
      onApplyFilters={statement.applyFilters}
      onClearFilters={statement.clearFilters}
      isLoading={statement.isLoading}
      error={statement.error}
    />
  );
}

/** Filtros do extrato. No desktop ficam dentro do card do perfil, por isso são uma peça à parte. */
export function WalletStatementFiltersDesktop({ statement }: Props) {
  return (
    <StatementFilterPanel
      title="Filtros"
      withDateRange
      filters={statement.filters}
      activeFilterCount={statement.activeFilterCount}
      typeOptions={statement.typeOptions}
      onApply={statement.applyFilters}
      onClear={statement.clearFilters}
    />
  );
}
