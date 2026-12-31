import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { WalletListCommandContext } from "@/features/wallets-overview/commands/types";
import type { Page } from "@/types/pagination.types";

/** O que a lista recebe nos dois viewports: busca e comandos do item. */
export interface WalletListBaseSlice {
  searchProps: { value: string; onValueChange: (value: string) => void };
  context: WalletListCommandContext;
}

export interface WalletListDesktopSlice extends WalletListBaseSlice {
  data: Page<WalletSummary>;
  /** Carteira com o painel aberto ao lado. */
  isInPanel: (wallet: WalletSummary) => boolean;
  paginationContext: {
    setPage: (val: number) => void;
    setPageSize: (val: number) => void;
  };
}

export interface WalletListMobileSlice extends WalletListBaseSlice {
  items: WalletSummary[];
  unfilteredTotal: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: (node: HTMLDivElement | null) => void;
}
