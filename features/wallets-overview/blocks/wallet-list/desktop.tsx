"use client";

import { WALLET_LIST_COMMANDS } from "@/features/wallets-overview/commands/list";
import { WalletSearch } from "@/features/wallets-overview/components/wallet-search";
import { WalletTable } from "@/features/wallets-overview/components/wallet-table";
import type { WalletListDesktopSlice } from "./types";

export function WalletListDesktop({ list }: { list: WalletListDesktopSlice }) {
  const { data } = list;

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <WalletSearch {...list.searchProps} className="" />
      </header>

      <WalletTable
        {...list.paginationContext}
        data={data}
        actions={WALLET_LIST_COMMANDS}
        actionContext={list.context}
        isRowActive={list.isInPanel}
      />

      <p className="text-xs text-muted-foreground">
        Mostrando {data.data.length} de {data.unfilteredTotal} carteiras
      </p>
    </>
  );
}
