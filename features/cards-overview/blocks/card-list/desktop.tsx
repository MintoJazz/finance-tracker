"use client";

import { CARD_LIST_COMMANDS } from "@/features/cards-overview/commands/list";
import { CardSearch } from "@/features/cards-overview/components/card-search";
import { CardTable } from "@/features/cards-overview/components/card-table";
import type { CardListDesktopSlice } from "./types";

export function CardListDesktop({ list }: { list: CardListDesktopSlice }) {
  const { data } = list;

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <CardSearch {...list.searchProps} className="" />
      </header>

      <CardTable
        {...list.paginationContext}
        data={data}
        actions={CARD_LIST_COMMANDS}
        actionContext={list.context}
        isRowActive={list.isInPanel}
      />

      <p className="text-xs text-muted-foreground">
        Mostrando {data.data.length} de {data.unfilteredTotal} cartões
      </p>
    </>
  );
}
