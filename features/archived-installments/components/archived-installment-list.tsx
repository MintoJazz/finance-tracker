import { renderActionIcon } from "@/components/actions/menu";
import { resolveActions } from "@/components/actions/resolve";
import { Button } from "@/components/ui/button";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { InstallmentAvatar } from "@/domain/installments/ui/components/installment-avatar";
import { getInstallmentSourceLabel } from "@/domain/installments/ui/themes/installment";
import { ARCHIVED_INSTALLMENT_COMMANDS, type ArchivedInstallmentListContext } from "@/features/archived-installments/commands/list";
import { formatMoney } from "@/lib/formatters";

interface Props {
  items: InstallmentSummary[];
  context: ArchivedInstallmentListContext;
}

/** Parcelamentos arquivados no desktop: tudo na linha, com a ação à mostra. */
export function ArchivedInstallmentList({ items, context }: Props) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border">
      {items.map((installment) => (
        <li key={installment.id} className="flex items-center gap-3 px-3 py-2.5">
          <InstallmentAvatar item={installment} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={installment.name}>
              {installment.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {installment.totalInstallments} {installment.totalInstallments === 1 ? "parcela" : "parcelas"} · {formatMoney(installment.totalAmount)} · {getInstallmentSourceLabel(installment)}
            </p>
          </div>
          {resolveActions(ARCHIVED_INSTALLMENT_COMMANDS, { ...context, item: installment }).map((action) => (
            <Button
              key={action.id}
              variant="outline"
              size="icon-sm"
              title={String(action.label)}
              aria-label={`${action.label} ${installment.name}`}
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
