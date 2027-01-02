"use client";

import { CycleStatementBlockMobile } from "@/domain/cycles/ui/blocks/cycle-statement/mobile";
import { StatementSectionMobile } from "@/domain/movements/ui/blocks/statement-section/mobile";
import { invoiceAmountSummary } from "./amount-summary";
import { INVOICE_SUMMARY_LABELS } from "./labels";
import type { InvoiceMobileSlice } from "./types";

const FILTER_DRAWER = {
  title: "Filtros da Fatura",
  description: "Filtre os lançamentos por tipo e direção.",
};

/** A gaveta do lançamento só mostra os detalhes: a fatura não tem ação por item. */
const ITEM_DRAWER = { actions: [], context: {} };

export function CardInvoiceMobile({ invoice }: { invoice: InvoiceMobileSlice }) {
  return (
    <CycleStatementBlockMobile
      cycleDetail={invoice.cycleDetail}
      isLoadingDetail={invoice.isLoadingDetail}
      detailError={invoice.detailError}
      summaryLabels={INVOICE_SUMMARY_LABELS}
      {...invoiceAmountSummary(invoice)}
      onNavigate={invoice.onNavigate}
    >
      <StatementSectionMobile
        title="Extrato"
        items={invoice.items}
        total={invoice.total}
        hasMore={invoice.hasMore}
        isLoadingMore={invoice.isLoadingMore}
        sentinelRef={invoice.sentinelRef}
        typeOptions={invoice.typeOptions}
        filterDrawer={FILTER_DRAWER}
        itemDrawer={ITEM_DRAWER}
        filters={invoice.filters}
        activeFilterCount={invoice.activeFilterCount}
        onApplyFilters={invoice.applyFilters}
        onClearFilters={invoice.clearFilters}
        isLoading={invoice.isLoading}
        error={invoice.error}
      />
    </CycleStatementBlockMobile>
  );
}
