"use client";

import { type ReactNode, useMemo, useState } from "react";
import { MobileList } from "@/components/mobile-list";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { WalletDrawer } from "@/domain/wallets/ui/blocks/wallet-drawer";
import { WalletRow } from "@/domain/wallets/ui/components/wallet-row";
import type { ActionInput } from "@/types/actions.types";

interface Props<TContext extends object> {
  items: WalletSummary[];
  actions: ActionInput<TContext & { item: WalletSummary }>;
  /** Contexto dos comandos, sem o item: a lista acrescenta o item aberto. */
  context: TContext;
  /** O que aparece no lugar da lista quando não há itens. */
  empty: ReactNode;
  /** Invólucro das linhas, para a tela que as põe dentro de um card. */
  wrap?: (list: ReactNode) => ReactNode;
}

export function WalletMobileList<TContext extends object>({
  items,
  actions,
  context,
  empty,
  wrap = (list) => list,
}: Props<TContext>) {
  const [activeWallet, setActiveWallet] = useState<WalletSummary | null>(null);
  const drawerContext = useMemo(
    () => (activeWallet ? { ...context, item: activeWallet } : undefined),
    [activeWallet, context],
  );

  if (items.length === 0) return empty;

  return (
    <>
      {wrap(
        <MobileList>
          {items.map((wallet) => (
            <WalletRow key={wallet.id} wallet={wallet} onSelect={() => setActiveWallet(wallet)} />
          ))}
        </MobileList>,
      )}

      <WalletDrawer
        wallet={activeWallet}
        onClose={() => setActiveWallet(null)}
        actions={actions}
        context={drawerContext}
      />
    </>
  );
}
