import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { WalletsOverviewBase } from "@/features/wallets-overview/hooks/use-wallets-overview";
import type { Page } from "@/types/pagination.types";

export interface WalletsOverviewDesktopProps extends WalletsOverviewBase {
  data: Page<WalletSummary>;
  paginationContext: {
    setPage: (val: number) => void;
    setPageSize: (val: number) => void;
  };
}

export interface WalletsOverviewMobileProps extends WalletsOverviewBase {
  items: WalletSummary[];
  total: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: (node: HTMLDivElement | null) => void;
}
