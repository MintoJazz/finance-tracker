import { DataTable } from "@/components/data-table";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { Action } from "@/types/actions.types";
import type { Page } from "@/types/pagination.types";
import { WALLET_COLUMNS } from "./columns";
import EmptyWalletTable from "./empty";

interface Props<TContext extends { onView: (wallet: WalletSummary) => void }> {
  data: Page<WalletSummary>;
  actions: Action<TContext & { item: WalletSummary }>[];
  actionContext: TContext;
  isRowActive?: (wallet: WalletSummary) => boolean;
  setPage?: (val: number) => void;
  setPageSize?: (val: number) => void;
}

export function WalletTable<TContext extends { onView: (wallet: WalletSummary) => void }>({
  data,
  actions,
  actionContext,
  isRowActive,
  setPage,
  setPageSize,
}: Props<TContext>) {
  if (data.data.length === 0) return <EmptyWalletTable />;

  return (
    <DataTable
      {...data}
      columns={WALLET_COLUMNS}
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
