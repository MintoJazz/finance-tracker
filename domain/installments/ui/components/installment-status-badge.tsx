import { Badge } from "@/components/ui/badge";
import { StatusPill, STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import { cn } from "@/lib/utils";
import { getInstallmentStatus } from "@/domain/installments/core/installment-status";
import type { InstallmentItemStatus, InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { INSTALLMENT_STATUS_THEMES } from "@/domain/installments/ui/themes/installment";

export interface InstallmentStatusBadgeProps {
    item?: Pick<
        InstallmentSummary,
        "paidInstallments" | "totalInstallments" | "isOverdue"
    >;
    status?: InstallmentItemStatus;
    className?: string;
}

/** Badge de status. Parcelamentos em andamento não exibem badge, como nas recorrências. */
export function InstallmentStatusBadge({
    item,
    status: explicitStatus,
    className,
}: InstallmentStatusBadgeProps) {
    const status = explicitStatus ?? (item ? getInstallmentStatus(item) : null);

    if (!status || status === "ACTIVE") {
        return null;
    }

    const theme = INSTALLMENT_STATUS_THEMES[status];

    return (
        <Badge variant="outline" className={cn(theme.badgeClassName, className)}>
            {theme.label}
        </Badge>
    );
}

/** Etiqueta compacta (lista mobile e gaveta). "Em andamento" é o normal e não aparece. */
export function InstallmentStatusPill({
    item,
}: {
    item: Pick<InstallmentSummary, "paidInstallments" | "totalInstallments" | "isOverdue">;
}) {
    const status = getInstallmentStatus(item);
    if (status === "ACTIVE") return null;
    const theme = INSTALLMENT_STATUS_THEMES[status];
    return <StatusPill tone={theme.tone}>{theme.label}</StatusPill>;
}

/** Situação em texto colorido, sem etiqueta: subtítulo da coluna na tabela, onde "Em andamento" também aparece. */
export function InstallmentStatusText({
    item,
}: {
    item: Pick<InstallmentSummary, "paidInstallments" | "totalInstallments" | "isOverdue">;
}) {
    const theme = INSTALLMENT_STATUS_THEMES[getInstallmentStatus(item)];
    return <span className={cn("truncate text-xs", STATUS_TEXT_TONE_CLASSES[theme.tone])}>{theme.label}</span>;
}
