"use client";

import { type ReactNode, useMemo, useState } from "react";
import { MobileList } from "@/components/mobile-list";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { RecurrenceDrawer } from "@/domain/recurrences/ui/blocks/recurrence-drawer";
import { RecurrenceRow } from "@/domain/recurrences/ui/components/recurrence-row";
import type { ActionInput } from "@/types/actions.types";

interface Props<TContext extends object> {
  items: RecurrenceSummary[];
  actions: ActionInput<TContext & { item: RecurrenceSummary }>;
  /** Contexto dos comandos, sem o item: a lista acrescenta o item aberto. */
  context: TContext;
  /** O que aparece no lugar da lista quando não há itens. */
  empty: ReactNode;
  /** Invólucro das linhas, para a tela que as põe dentro de um card. */
  wrap?: (list: ReactNode) => ReactNode;
}

export function RecurrenceMobileList<TContext extends object>({
  items,
  actions,
  context,
  empty,
  wrap = (list) => list,
}: Props<TContext>) {
  const [activeRecurrence, setActiveRecurrence] = useState<RecurrenceSummary | null>(null);
  const drawerContext = useMemo(
    () => (activeRecurrence ? { ...context, item: activeRecurrence } : undefined),
    [activeRecurrence, context],
  );

  if (items.length === 0) return empty;

  return (
    <>
      {wrap(
        <MobileList>
          {items.map((recurrence) => (
            <RecurrenceRow key={recurrence.id} recurrence={recurrence} onSelect={() => setActiveRecurrence(recurrence)} />
          ))}
        </MobileList>,
      )}

      <RecurrenceDrawer
        recurrence={activeRecurrence}
        onClose={() => setActiveRecurrence(null)}
        actions={actions}
        context={drawerContext}
      />
    </>
  );
}
