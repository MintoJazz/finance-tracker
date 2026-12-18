"use client";

import { Badge } from "@/components/ui/badge";
import { CycleStatementBlockDesktop } from "@/domain/cycles/ui/blocks/cycle-statement/desktop";
import { StatementSectionDesktop } from "@/domain/movements/ui/blocks/statement-section/desktop";
import { StatementFilterPanel } from "@/domain/movements/ui/components/statement-filter-panel";
import { INVOICE_SUMMARY_LABELS } from "./labels";
import type { InvoiceDesktopSlice } from "./types";

interface Props {
  invoice: InvoiceDesktopSlice;
}

/** Coluna principal: o ciclo da fatura e o extrato dele. */
export function CardInvoiceDesktop({ invoice }: Props) {
  const { data, activeFilterCount } = invoice;

  return (
    <CycleStatementBlockDesktop
      cycleDetail={invoice.cycleDetail}
      isLoadingDetail={invoice.isLoadingDetail}
      detailError={invoice.detailError}
      summaryLabels={INVOICE_SUMMARY_LABELS}
      onNavigate={invoice.onNavigate}
    >
      <StatementSectionDesktop
        className="mt-2"
        header={
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold tracking-tight text-foreground">Extrato</h3>
              <Badge variant="outline" className="tabular-nums text-xs">
                {data?.total ?? 0}
              </Badge>
            </div>

            {activeFilterCount > 0 && (
              <span className="text-xs text-muted-foreground">
                {activeFilterCount} {activeFilterCount === 1 ? "filtro ativo" : "filtros ativos"}
              </span>
            )}
          </div>
        }
        data={data}
        paginationContext={invoice.paginationContext}
        filters={invoice.filters}
        activeFilterCount={activeFilterCount}
        onApplyFilters={invoice.applyFilters}
        onClearFilters={invoice.clearFilters}
        isLoading={invoice.isLoading}
        error={invoice.error}
      />
    </CycleStatementBlockDesktop>
  );
}

/** Filtros da fatura. No desktop ficam dentro do card do perfil, por isso são uma peça à parte. */
export function CardInvoiceFiltersDesktop({ invoice }: Props) {
  return (
    <StatementFilterPanel
      title="Filtros da fatura"
      filters={invoice.filters}
      activeFilterCount={invoice.activeFilterCount}
      typeOptions={invoice.typeOptions}
      onApply={invoice.applyFilters}
      onClear={invoice.clearFilters}
    />
  );
}
