"use client";

import { CycleStatementBlockDesktop } from "@/domain/cycles/ui/blocks/cycle-statement/desktop";
import { StatementSectionDesktop } from "@/domain/movements/ui/blocks/statement-section/desktop";
import { invoiceAmountSummary } from "./amount-summary";
import { INVOICE_SUMMARY_LABELS } from "./labels";
import type { InvoiceDesktopSlice } from "./types";

/** O ciclo da fatura e o extrato dele. */
export function CardInvoiceDesktop({ invoice }: { invoice: InvoiceDesktopSlice }) {
  return (
    <CycleStatementBlockDesktop
      cycleDetail={invoice.cycleDetail}
      isLoadingDetail={invoice.isLoadingDetail}
      detailError={invoice.detailError}
      summaryLabels={INVOICE_SUMMARY_LABELS}
      {...invoiceAmountSummary(invoice)}
      onNavigate={invoice.onNavigate}
    >
      <StatementSectionDesktop
        data={invoice.data}
        paginationContext={invoice.paginationContext}
        typeOptions={invoice.typeOptions}
        basePath={invoice.basePath}
        filters={invoice.filters}
        activeFilterCount={invoice.activeFilterCount}
        onApplyFilters={invoice.applyFilters}
        onClearFilters={invoice.clearFilters}
        isLoading={invoice.isLoading}
        error={invoice.error}
      />
    </CycleStatementBlockDesktop>
  );
}
