"use client";

import { WalletMobileList } from "@/domain/wallets/ui/blocks/wallet-mobile-list";
import { WALLET_LIST_COMMANDS } from "@/features/wallets-overview/commands/list";
import { EmptyWalletList } from "@/features/wallets-overview/components/empty-wallet-list";
import { LoadMoreFooter } from "@/features/wallets-overview/components/load-more-footer";
import { WalletSearch } from "@/features/wallets-overview/components/wallet-search";
import type { WalletListMobileSlice } from "./types";

export function WalletListMobile({ list }: { list: WalletListMobileSlice }) {
  const { items } = list;

  return (
    <>
      <div className="flex flex-col gap-2.5 px-4">
        <WalletSearch
          {...list.searchProps}
          className="w-full"
          iconClassName="size-4 text-muted-foreground"
        />
      </div>

      <div className="flex items-center justify-between gap-2 px-4">
        <div className="text-sm text-muted-foreground tabular-nums">
          {items.length} de {list.unfilteredTotal}
        </div>
      </div>

      <WalletMobileList
        items={items}
        actions={WALLET_LIST_COMMANDS}
        context={list.context}
        empty={
          <div className="px-4">
            <EmptyWalletList />
          </div>
        }
      />

      <LoadMoreFooter
        hasItems={items.length > 0}
        hasMore={list.hasMore}
        isLoadingMore={list.isLoadingMore}
        sentinelRef={list.sentinelRef}
      />
    </>
  );
}
