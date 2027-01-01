"use client";

import React from "react";
import { Eye, EyeOff } from "lucide-react";
import { EntityIcon, getEntityColorTheme } from "@/components/entity-avatar";
import {
    ProfileCard,
    ProfileCardAvatar,
    ProfileCardBanner,
    ProfileCardContent,
} from "@/components/profile-card";
import { getHashColorStyle } from "@/lib/avatar-utils";
import { formatOptionalMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { RecurrenceStatusBadge } from "@/domain/recurrences/ui/components/recurrence-status-badge";
import {
    formatRecurrenceDue,
    RECURRENCE_FREQUENCY_LABELS,
} from "@/domain/recurrences/ui/themes/recurrence";
import type { RecurrenceFrequency } from "@/domain/recurrences/models/recurrence.schema";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";

export interface RecurrenceProfileCardProps {
    recurrence: RecurrenceDetails;
    isVisible: boolean;
    onToggleVisibility: () => void;
    className?: string;
}

export function RecurrenceProfileCard({
    recurrence,
    isVisible,
    onToggleVisibility,
    className,
}: RecurrenceProfileCardProps) {
    const {
        name,
        isActive,
        isArchived,
        category,
        paymentMethod,
        frequency,
        currentAmount,
        direction,
    } = recurrence;

    const { palette, style: colorStyle } = getEntityColorTheme(recurrence.color);
    const hasCategoryTheme = Boolean(palette || colorStyle);
    const hashStyle = hasCategoryTheme ? null : getHashColorStyle(name);

    const bannerBackground =
        colorStyle?.backgroundColor ?? hashStyle?.backgroundColor;
    const avatarBorderColor =
        colorStyle?.borderColor || colorStyle?.color || hashStyle?.color;

    const frequencyLabel =
        RECURRENCE_FREQUENCY_LABELS[frequency as RecurrenceFrequency] ?? frequency;

    return (
        <ProfileCard isArchived={isArchived || !isActive} className={className}>
            <ProfileCardBanner
                className={cn(palette?.bg)}
                style={bannerBackground ? { backgroundColor: bannerBackground } : undefined}
            >
                <ProfileCardAvatar
                    className={cn(palette?.border)}
                    style={avatarBorderColor ? { borderColor: avatarBorderColor } : undefined}
                    isArchived={isArchived || !isActive}
                >
                    <div
                        style={colorStyle ?? (hashStyle ? { color: hashStyle.color } : undefined)}
                        className={cn(
                            "flex size-full items-center justify-center rounded-2xl",
                            palette
                                ? cn(palette.bg, palette.text)
                                : !colorStyle && !hashStyle && "text-muted-foreground",
                            !isActive && "opacity-75"
                        )}
                    >
                        <EntityIcon name={recurrence.icon} size={24} />
                    </div>
                </ProfileCardAvatar>
            </ProfileCardBanner>

            <ProfileCardContent>
                {/* Nome, Status e Detalhes da Regra */}
                <div className="flex flex-col items-center justify-center text-center gap-1">
                    <div className="flex items-center justify-center gap-1.5 max-w-full">
                        <h2
                            className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate"
                            title={name}
                        >
                            {name}
                        </h2>
                        <RecurrenceStatusBadge item={recurrence} className="shrink-0" />
                    </div>

                    <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                        <span>{frequencyLabel}</span>
                        <span>•</span>
                        <span>{formatRecurrenceDue(recurrence, { withPrefix: true })}</span>
                    </div>

                    {paymentMethod && (
                        <span className="max-w-full truncate text-xs text-muted-foreground">
                            {paymentMethod.kind === "CREDIT" ? "Cartão" : "Carteira"} • {paymentMethod.name}
                        </span>
                    )}

                    {category?.name && (
                        <span className="text-[11px] text-muted-foreground/80 truncate">
                            {category.name}
                        </span>
                    )}
                </div>

                {/* Seção de Valor Previsto */}
                <div className="flex flex-col gap-1 mt-1">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                            {direction === "CREDIT"
                                ? "Recebimento recorrente"
                                : "Cobrança recorrente"}
                        </span>
                        <button
                            type="button"
                            onClick={onToggleVisibility}
                            className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5 rounded-full transition-colors"
                            aria-label={
                                isVisible ? "Ocultar valor" : "Mostrar valor"
                            }
                        >
                            {isVisible ? (
                                <Eye className="size-3.5 sm:size-4" />
                            ) : (
                                <EyeOff className="size-3.5 sm:size-4" />
                            )}
                        </button>
                    </div>

                    <div
                        className={cn(
                            "text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums transition-colors text-foreground",
                            !isActive && "opacity-75"
                        )}
                    >
                        {isVisible ? formatOptionalMoney(currentAmount) : "R$ ••••••"}
                    </div>
                </div>

            </ProfileCardContent>
        </ProfileCard>
    );
}
