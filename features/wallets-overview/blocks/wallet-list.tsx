"use client";

import { useMemo, useState } from "react";
import { MobileList } from "@/components/mobile-list";
import { WalletDrawer } from "@/domain/wallets/ui/blocks/wallet-drawer";
import { WalletRow } from "@/domain/wallets/ui/components/wallet-row";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { WALLET_LIST_COMMANDS } from "@/features/wallets-overview/commands/list";
import type { WalletListCommandContext } from "@/features/wallets-overview/commands/types";
import { EmptyWalletList } from "@/features/wallets-overview/components/empty-wallet-list";

interface Props {
  data: WalletSummary[];
  commandContext: WalletListCommandContext;
}

export function WalletList({ data, commandContext }: Props) {
  const [activeWallet, setActiveWallet] = useState<WalletSummary | null>(null);
  const drawerContext = useMemo(
    () => (activeWallet ? { ...commandContext, item: activeWallet } : undefined),
    [activeWallet, commandContext],
  );

  if (data.length === 0) {
    return (
      <div className="px-4">
        <EmptyWalletList />
      </div>
    );
  }

  return (
    <MobileList>
      {data.map((wallet) => (
        <WalletRow key={wallet.id} wallet={wallet} onSelect={() => setActiveWallet(wallet)} />
      ))}

      <WalletDrawer
        wallet={activeWallet}
        onClose={() => setActiveWallet(null)}
        actions={WALLET_LIST_COMMANDS}
        context={drawerContext}
      />
    </MobileList>
  );
}
