"use client";

import { Eye, EyeOff } from "lucide-react";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { EntityIcon, getEntityColorTheme } from "@/components/entity-avatar";
import {
    ProfileCard,
    ProfileCardAvatar,
    ProfileCardBanner,
    ProfileCardContent,
} from "@/components/profile-card";
import { Progress } from "@/components/ui/progress";
import { getHashColorStyle } from "@/lib/avatar-utils";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { getRemainingAmount } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import {
    formatInstallmentNextDue,
    getInstallmentTypeLine,
} from "@/domain/installments/ui/themes/installment";
import { InstallmentStatusBadge } from "@/domain/installments/ui/components/installment-status-badge";

export interface InstallmentProfileCardProps {
    installment: InstallmentSummary;
    isVisible: boolean;
    onToggleVisibility: () => void;
    className?: string;
}

export function InstallmentProfileCard({
    installment,
    isVisible,
    onToggleVisibility,
    className,
}: InstallmentProfileCardProps) {
    const { name, icon, color, category, isArchived, paidInstallments, totalInstallments, endsAt } =
        installment;

    const { palette, style: colorStyle } = getEntityColorTheme(color);
    const hashStyle = palette || colorStyle ? null : getHashColorStyle(name);
    const bannerBackground = colorStyle?.backgroundColor ?? hashStyle?.backgroundColor;
    const avatarBorderColor = colorStyle?.borderColor || colorStyle?.color || hashStyle?.color;

    return (
        <ProfileCard isArchived={isArchived} className={className}>
            <ProfileCardBanner
                className={cn(palette?.bg)}
                style={bannerBackground ? { backgroundColor: bannerBackground } : undefined}
            >
                <ProfileCardAvatar
                    className={cn(palette?.border)}
                    style={avatarBorderColor ? { borderColor: avatarBorderColor } : undefined}
                    isArchived={isArchived}
                >
                    <div
                        style={colorStyle ?? (hashStyle ? { color: hashStyle.color } : undefined)}
                        className={cn(
                            "flex size-full items-center justify-center rounded-2xl",
                            palette && cn(palette.bg, palette.text)
                        )}
                    >
                        <EntityIcon name={icon} size={24} />
                    </div>
                </ProfileCardAvatar>
            </ProfileCardBanner>

            <ProfileCardContent>
                <div className="flex flex-col items-center justify-center text-center gap-1">
                    <div className="flex items-center justify-center gap-1.5 max-w-full">
                        <h2
                            className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate"
                            title={name}
                        >
                            {name}
                        </h2>
                        {isArchived ? (
                            <ArchivedBadge size="sm" />
                        ) : (
                            <InstallmentStatusBadge item={installment} className="shrink-0" />
                        )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                        {getInstallmentTypeLine(installment)}
                    </span>
                    {category && (
                        <span className="text-[11px] text-muted-foreground/80 truncate">
                            {category.name}
                        </span>
                    )}
                </div>

                <div className="flex flex-col gap-1 mt-1">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                            Saldo devedor
                        </span>
                        <button
                            type="button"
                            onClick={onToggleVisibility}
                            className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5 rounded-full transition-colors"
                            aria-label={isVisible ? "Ocultar valor" : "Mostrar valor"}
                        >
                            {isVisible ? (
                                <Eye className="size-3.5 sm:size-4" />
                            ) : (
                                <EyeOff className="size-3.5 sm:size-4" />
                            )}
                        </button>
                    </div>
                    <div className="text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums text-foreground">
                        {isVisible ? formatMoney(getRemainingAmount(installment)) : "R$ ••••••"}
                    </div>
                    <Progress
                        value={paidInstallments}
                        max={Math.max(1, totalInstallments)}
                        trackClassName="h-1.5"
                        className="mt-1"
                        aria-label="Parcelas pagas"
                    />
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {paidInstallments} de {totalInstallments} pagas
                    </span>
                </div>
            </ProfileCardContent>

            <div className="border-t border-border/40 mx-4 sm:mx-4.5" />

            <dl className="flex flex-col gap-1.5 px-4 sm:px-4.5 py-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Próximo vencimento</dt>
                    <dd className="font-medium tabular-nums">
                        {formatInstallmentNextDue(installment)}
                    </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Término</dt>
                    <dd className="font-medium tabular-nums">
                        {endsAt ? formatCivilDate(endsAt) : "—"}
                    </dd>
                </div>
            </dl>
        </ProfileCard>
    );
}
