import { renderActionIcon } from "@/components/actions/menu";
import { resolveActions } from "@/components/actions/resolve";
import BalanceAvatar from "@/components/balance-avatar";
import { Button } from "@/components/ui/button";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import { ARCHIVED_CARD_COMMANDS, type ArchivedCardListContext } from "@/features/archived-cards/commands/list";
import { formatMoney } from "@/lib/formatters";

interface Props {
  items: CardSummary[];
  context: ArchivedCardListContext;
}

/** Cartões arquivados no desktop: tudo na linha, com a ação à mostra. */
export function ArchivedCardList({ items, context }: Props) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border">
      {items.map((card) => (
        <li key={card.id} className="flex items-center gap-3 px-3 py-2.5">
          <BalanceAvatar name={card.name} isArchived size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={card.name}>
              {card.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              Limite de {formatMoney(card.limit)} · Vence dia {card.dueDay}
            </p>
          </div>
          {resolveActions(ARCHIVED_CARD_COMMANDS, { ...context, item: card }).map((action) => (
            <Button
              key={action.id}
              variant="outline"
              size="icon-sm"
              title={String(action.label)}
              aria-label={`${action.label} ${card.name}`}
              onClick={() => void action.onClick?.()}
            >
              {renderActionIcon(action.icon, "size-4")}
            </Button>
          ))}
        </li>
      ))}
    </ul>
  );
}
