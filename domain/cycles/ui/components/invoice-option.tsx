import type { EntityPickerItem } from "@/components/entity-picker";
import type { PickerOption } from "@/components/option-picker";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CYCLE_STATUS_THEME, resolveCycleStatusLabel, STATUS_BADGE_CLASSES } from "@/domain/cycles/ui/themes/cycle-status";
import { formatCivilDate, formatMoney, formatOptionalMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const dayMonth = (civil: string) => formatCivilDate(civil).slice(0, 5);

/** O período de uma fatura, sem o ano. */
export const periodText = ({ from, to }: Pick<CycleListItem, "from" | "to">) => `${dayMonth(from)} a ${dayMonth(to)}`;

/** Computador: a fatura na lista que abre ao lado do campo. */
export const toInvoiceOption = (invoice: CycleListItem): PickerOption => ({
    id: invoice.from,
    label: invoice.title,
    detail: `${periodText(invoice)}, ${resolveCycleStatusLabel(invoice.status, invoice.direction).toLowerCase()}`,
    extra: invoice.amount ? formatMoney(invoice.amount) : undefined,
});

/** Celular: a fatura como opção do seletor, com nome e situação, período e vencimento, valor. */
export function toInvoicePickerItem(invoice: CycleListItem, cardColor: string | null | undefined): EntityPickerItem<string> {
    const statusLabel = resolveCycleStatusLabel(invoice.status, invoice.direction);
    return {
        id: invoice.from,
        color: cardColor,
        titleText: invoice.title,
        title: (
            <div className="flex min-w-0 items-center gap-2">
                <span className="truncate">{invoice.title}</span>
                <span className={cn("shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none transition-colors", STATUS_BADGE_CLASSES[CYCLE_STATUS_THEME[invoice.status].tone])}>{statusLabel}</span>
            </div>
        ),
        subtitle: `${periodText(invoice)} • Venc. ${formatCivilDate(invoice.dueDate ?? invoice.to)}`,
        extra: <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">{formatOptionalMoney(invoice.amount)}</span>,
        keywords: [invoice.title, statusLabel],
    };
}
