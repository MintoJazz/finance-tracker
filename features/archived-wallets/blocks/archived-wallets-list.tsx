"use client";

import { Archive } from "lucide-react";
import { useMemo, useState } from "react";
import { MobileList } from "@/components/mobile-list";
import { Card } from "@/components/ui/card";
import { WalletDrawer } from "@/domain/wallets/ui/blocks/wallet-drawer";
import { WalletRow } from "@/domain/wallets/ui/components/wallet-row";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { ARCHIVED_WALLET_COMMANDS } from "@/features/archived-wallets/commands/list";

interface Props {
  items: WalletSummary[];
  onRestore: (wallet: WalletSummary) => void;
}

export function ArchivedWalletsList({ items, onRestore }: Props) {
  const [activeWallet, setActiveWallet] = useState<WalletSummary | null>(null);
  const drawerContext = useMemo(
    () => (activeWallet ? { item: activeWallet, onRestore } : undefined),
    [activeWallet, onRestore],
  );

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 p-8 text-center text-muted-foreground border border-dashed rounded-lg bg-muted/10">
        <Archive className="size-8 stroke-[1.5] text-muted-foreground/60" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-foreground">Nenhuma carteira arquivada</p>
          <p className="text-xs text-muted-foreground">Não há carteiras arquivadas para exibir.</p>
        </div>
      </div>
    );
  }

  return (
    <Card className="overflow-hidden p-0">
      <MobileList>
        {items.map((wallet) => (
          <WalletRow key={wallet.id} wallet={wallet} onSelect={() => setActiveWallet(wallet)} />
        ))}
      </MobileList>

      <WalletDrawer
        wallet={activeWallet}
        onClose={() => setActiveWallet(null)}
        actions={ARCHIVED_WALLET_COMMANDS}
        context={drawerContext}
      />
    </Card>
  );
}
