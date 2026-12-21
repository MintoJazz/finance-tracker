import type { StatusTone } from "@/components/status-pill";
import { formatCivilDate } from "@/lib/formatters";
import type {
    InstallmentItemStatus,
    InstallmentSummary,
    InstallmentStatus,
    InstallmentType,
} from "@/domain/installments/models/installment.schema";

export const INSTALLMENT_TYPE_LABELS: Record<InstallmentType, string> = {
    INVOICE: "Em fatura",
    MONTHLY: "Mês a mês",
};

export const INSTALLMENT_TYPE_FILTER_THEMES: Record<
    InstallmentType | "ALL",
    { label: string }
> = {
    ALL: { label: "Todos" },
    INVOICE: { label: INSTALLMENT_TYPE_LABELS.INVOICE },
    MONTHLY: { label: INSTALLMENT_TYPE_LABELS.MONTHLY },
};

export const INSTALLMENT_STATUS_FILTER_THEMES: Record<
    InstallmentStatus,
    { label: string }
> = {
    ALL: { label: "Todos" },
    ACTIVE: { label: "Em andamento" },
    OVERDUE: { label: "Atrasados" },
    PAID: { label: "Quitados" },
};

export const INSTALLMENT_STATUS_THEMES: Record<
    InstallmentItemStatus,
    { label: string; badgeClassName: string; tone: StatusTone }
> = {
    ACTIVE: {
        label: "Em andamento",
        tone: "success",
        badgeClassName:
            "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    },
    OVERDUE: {
        label: "Atrasado",
        tone: "danger",
        badgeClassName:
            "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
    },
    PAID: {
        label: "Quitado",
        tone: "neutral",
        badgeClassName: "text-muted-foreground border-border",
    },
};

/** Origem da parcela: nome do cartão (em fatura) ou "Mês a mês". */
export function getInstallmentSourceLabel(
    item: Pick<InstallmentSummary, "type" | "card">
): string {
    return item.type === "INVOICE" && item.card
        ? item.card.name
        : INSTALLMENT_TYPE_LABELS.MONTHLY;
}

/** Tipo do parcelamento no perfil: "Em fatura • nome do cartão" ou "Mês a mês". */
export function getInstallmentTypeLine(item: Pick<InstallmentSummary, "type" | "card">): string {
    const type = INSTALLMENT_TYPE_LABELS[item.type];
    return item.card ? `${type} • ${item.card.name}` : type;
}

/** Vencimento da próxima parcela, ou "Quitado" quando não há mais parcelas. */
export function formatInstallmentNextDue(
    item: Pick<InstallmentSummary, "nextDueDate">,
    { withPrefix = false }: { withPrefix?: boolean } = {}
): string {
    if (!item.nextDueDate) return "Quitado";
    const date = formatCivilDate(item.nextDueDate);
    return withPrefix ? `Próx. ${date}` : date;
}

/** Cor da barra de progresso por situação; ativo usa a cor padrão. */
export const INSTALLMENT_PROGRESS_INDICATORS: Partial<Record<InstallmentItemStatus, string>> = {
    OVERDUE: "bg-rose-500",
    PAID: "bg-emerald-500",
};
