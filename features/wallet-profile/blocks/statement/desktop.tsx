"use client";

import { StatementSectionDesktop } from "@/domain/movements/ui/blocks/statement-section/desktop";
import type { StatementDesktopSlice } from "./types";

/** Busca, filtros e lançamentos da carteira. */
export function WalletStatementDesktop({ statement }: { statement: StatementDesktopSlice }) {
  return (
    <StatementSectionDesktop
      data={statement.data}
      paginationContext={statement.paginationContext}
      typeOptions={statement.typeOptions}
      withDateRange
      basePath={statement.basePath}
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
