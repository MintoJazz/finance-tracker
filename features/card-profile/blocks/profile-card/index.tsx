"use client";

import { CreditCard, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import {
  ProfileCard,
  ProfileCardAvatar,
  ProfileCardBanner,
  ProfileCardContent,
} from "@/components/profile-card";
import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import { CardLimitProgress } from "@/features/card-profile/components/card-limit-progress";
import { getHashColorStyle } from "@/lib/avatar-utils";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface Props {
  profile: CardDetails;
  className?: string;
  /** Seções abaixo do limite (no desktop, os filtros da fatura). */
  children?: React.ReactNode;
}

export function CardProfileCard({ profile, className, children }: Props) {
  const [isVisible, setIsVisible] = useState(true);
  const hashStyle = getHashColorStyle(profile.name);

  return (
        <ProfileCard isArchived={profile.isArchived} className={className}>
            <ProfileCardBanner
                style={{ backgroundColor: hashStyle.backgroundColor }}
            >
                <ProfileCardAvatar
                    style={{ borderColor: hashStyle.color }}
                    isArchived={profile.isArchived}
                >
                    <CreditCard
                        className="size-6 text-muted-foreground stroke-[1.75]"
                        color={hashStyle.color}
                    />
                </ProfileCardAvatar>
            </ProfileCardBanner>
            <ProfileCardContent>
                {/* Nome do Cartão e Regra de Fechamento/Vencimento */}
                <div className="flex flex-col items-center justify-center text-center gap-0.5">
                    <div className="flex items-center justify-center gap-1.5 max-w-full">
                        <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate">
                            {profile.name}
                        </h2>
                        {profile.isArchived && (
                            <ArchivedBadge size="sm" />
                        )}
                    </div>
                    <span className="text-[11px] sm:text-xs text-muted-foreground">
                        Fecha dia {profile.closingDay} • Vence dia{" "}
                        {profile.dueDay}
                    </span>
                </div>

                {/* Seção de Limite Disponível + Barra de Uso */}
                <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                            Limite disponível
                        </span>
                        <button
                            type="button"
                            onClick={() => setIsVisible((v) => !v)}
                            className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5 rounded-full transition-colors"
                            aria-label={
                                isVisible
                                    ? "Ocultar limites"
                                    : "Mostrar limites"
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
                            profile.isArchived && "opacity-75"
                        )}
                    >
                        {isVisible
                            ? formatMoney(profile.availableLimit)
                            : "R$ ••••••"}
                    </div>
                    <CardLimitProgress
                        limit={profile.limit}
                        usedLimit={profile.usedLimit}
                        isVisible={isVisible}
                    />
                </div>
      </ProfileCardContent>
      {children}
    </ProfileCard>
  );
}
