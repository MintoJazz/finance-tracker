"use client";

import { StatementSectionMobile } from "@/domain/movements/ui/blocks/statement-section/mobile";
import { STATEMENT_ITEM_ACTIONS } from "@/features/wallet-profile/commands/statement";
import type { StatementMobileSlice } from "./types";

interface Props {
  statement: StatementMobileSlice;
}

const FILTER_DRAWER = {
  title: "Filtros do Extrato",
  description: "Filtre as movimentações por período, tipo e direção.",
};

export function WalletStatementMobile({ statement }: Props) {
  return (
    <StatementSectionMobile
      title="Movimentações"
      items={statement.items}
      total={statement.total}
      hasMore={statement.hasMore}
      isLoadingMore={statement.isLoadingMore}
      sentinelRef={statement.sentinelRef}
      typeOptions={statement.typeOptions}
      filterDrawer={FILTER_DRAWER}
      withDateRange
      itemDrawer={{ actions: STATEMENT_ITEM_ACTIONS, context: statement.actionContext }}
      filters={statement.filters}
      activeFilterCount={statement.activeFilterCount}
      onApplyFilters={statement.applyFilters}
      onClearFilters={statement.clearFilters}
      isLoading={statement.isLoading}
      error={statement.error}
    />
  );
}
