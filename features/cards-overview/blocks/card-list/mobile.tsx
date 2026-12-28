"use client";

import { CardMobileList } from "@/domain/cards/ui/blocks/card-mobile-list";
import { CARD_LIST_COMMANDS } from "@/features/cards-overview/commands/list";
import { CardSearch } from "@/features/cards-overview/components/card-search";
import { EmptyCardList } from "@/features/cards-overview/components/empty-card-list";
import { LoadMoreFooter } from "@/features/cards-overview/components/load-more-footer";
import type { CardListMobileSlice } from "./types";

export function CardListMobile({ list }: { list: CardListMobileSlice }) {
  const { items } = list;

  return (
    <>
      <div className="flex flex-col gap-2.5 px-4">
        <CardSearch
          {...list.searchProps}
          className="w-full"
          iconClassName="size-4 text-muted-foreground"
        />
      </div>

      <div className="flex items-center justify-between gap-2 px-4">
        <span className="text-xs text-muted-foreground tabular-nums">
          {items.length} de {list.unfilteredTotal}
        </span>
      </div>

      <CardMobileList
        items={items}
        actions={CARD_LIST_COMMANDS}
        context={list.context}
        empty={
          <div className="px-4">
            <EmptyCardList />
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
