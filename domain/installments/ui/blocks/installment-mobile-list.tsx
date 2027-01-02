"use client";

import { type ReactNode, useMemo, useState } from "react";
import { MobileList } from "@/components/mobile-list";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { InstallmentDrawer } from "@/domain/installments/ui/blocks/installment-drawer";
import { InstallmentRow } from "@/domain/installments/ui/components/installment-row";
import type { ActionInput } from "@/types/actions.types";

interface Props<TContext extends object> {
  items: InstallmentSummary[];
  actions: ActionInput<TContext & { item: InstallmentSummary }>;
  /** Contexto dos comandos, sem o item: a lista acrescenta o item aberto. */
  context: TContext;
  /** O que aparece no lugar da lista quando não há itens. */
  empty: ReactNode;
  /** Invólucro das linhas, para a tela que as põe dentro de um card. */
  wrap?: (list: ReactNode) => ReactNode;
}

export function InstallmentMobileList<TContext extends object>({
  items,
  actions,
  context,
  empty,
  wrap = (list) => list,
}: Props<TContext>) {
  const [active, setActive] = useState<InstallmentSummary | null>(null);
  const drawerContext = useMemo(() => (active ? { ...context, item: active } : undefined), [active, context]);

  if (items.length === 0) return empty;

  return (
    <>
      {wrap(
        <MobileList>
          {items.map((installment) => (
            <InstallmentRow key={installment.id} installment={installment} onSelect={() => setActive(installment)} />
          ))}
        </MobileList>,
      )}

      <InstallmentDrawer installment={active} onClose={() => setActive(null)} actions={actions} context={drawerContext} />
    </>
  );
}
