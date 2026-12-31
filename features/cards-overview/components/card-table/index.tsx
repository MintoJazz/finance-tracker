import { DataTable } from "@/components/data-table";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { Action } from "@/types/actions.types";
import type { Page } from "@/types/pagination.types";
import { CARD_COLUMNS } from "./columns";
import { EmptyCardTable } from "./empty";

interface Props<TContext extends { onView: (card: CardSummary) => void }> {
  data: Page<CardSummary>;
  actions: Action<TContext & { item: CardSummary }>[];
  actionContext: TContext;
  isRowActive?: (card: CardSummary) => boolean;
  setPage?: (val: number) => void;
  setPageSize?: (val: number) => void;
}

export function CardTable<TContext extends { onView: (card: CardSummary) => void }>({
  data,
  actions,
  actionContext,
  isRowActive,
  setPage,
  setPageSize,
}: Props<TContext>) {
  if (data.data.length === 0) return <EmptyCardTable />;

  return (
    <DataTable
      {...data}
      columns={CARD_COLUMNS}
      rowActions={actions}
      actionContext={actionContext}
      showHeader={false}
      manualPagination
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
      isRowActive={isRowActive}
      onRowClick={(row) => actionContext.onView(row.original)}
    />
  );
}
