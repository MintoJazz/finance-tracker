"use client";

import { type ReactNode, useMemo, useState } from "react";
import { MobileList } from "@/components/mobile-list";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import { CardDrawer } from "@/domain/cards/ui/blocks/card-drawer";
import { CardRow } from "@/domain/cards/ui/components/card-row";
import type { ActionInput } from "@/types/actions.types";

interface Props<TContext extends object> {
  items: CardSummary[];
  actions: ActionInput<TContext & { item: CardSummary }>;
  /** Contexto dos comandos, sem o item: a lista acrescenta o item aberto. */
  context: TContext;
  /** O que aparece no lugar da lista quando não há itens. */
  empty: ReactNode;
  /** Invólucro das linhas, para a tela que as põe dentro de um card. */
  wrap?: (list: ReactNode) => ReactNode;
}

export function CardMobileList<TContext extends object>({
  items,
  actions,
  context,
  empty,
  wrap = (list) => list,
}: Props<TContext>) {
  const [activeCard, setActiveCard] = useState<CardSummary | null>(null);
  const drawerContext = useMemo(
    () => (activeCard ? { ...context, item: activeCard } : undefined),
    [activeCard, context],
  );

  if (items.length === 0) return empty;

  return (
    <>
      {wrap(
        <MobileList>
          {items.map((card) => (
            <CardRow key={card.id} card={card} onSelect={() => setActiveCard(card)} />
          ))}
        </MobileList>,
      )}

      <CardDrawer
        card={activeCard}
        onClose={() => setActiveCard(null)}
        actions={actions}
        context={drawerContext}
      />
    </>
  );
}
