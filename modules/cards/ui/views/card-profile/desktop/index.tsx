"use client";

import { useState } from "react";
import { CreditCard, Eye, EyeOff } from "lucide-react";
import { ErrorView } from "@/components/error-view";
import {
    ProfileCard,
    ProfileCardAvatar,
    ProfileCardBanner,
    ProfileCardContent,
} from "@/components/profile-card";
import { getHashColorStyle } from "@/lib/avatar-utils";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { CardLimitProgress } from "@/modules/cards/ui/components/card-profile/card-limit-progress";
import { useGlobalActions } from "@/components/global-actions";
import { CARD_PROFILE_ACTIONS } from "@/modules/cards/ui/menu-actions";
import { CardProfileSkeleton } from "@/modules/cards/ui/components/card-profile/skeletons/profile-skeleton";
import { ArchiveCardModalViewDesktop } from "../../archive-card-modal";
import { RestoreCardModalViewDesktop } from "../../restore-card-modal";
import { StatementFilterPanel } from "@/domain/movements/ui/components/statement-filter-panel";
import { CycleStatementDesktopView } from "@/modules/cards/ui/views/cycle-statement/desktop";
import { CardProfileDesktopProps } from "../types";
import { ArchivedBadge } from "@/components/archived/archived-badge";

export default function CardProfileViewDesktop({
    profile,
    isLoadingProfile,
    profileError,
    cardActionsContext,
    archiveContext,
    restoreContext,
    statementProps,
}: CardProfileDesktopProps) {
    const [isVisible, setIsVisible] = useState(true);
    useGlobalActions(CARD_PROFILE_ACTIONS, {
        context: profile ? { ...cardActionsContext, item: profile } : undefined,
        enabled: Boolean(profile),
    });

    if (profileError) {
        return (
            <ErrorView
                title="Erro ao carregar cartão"
                error={profileError}
            />
        );
    }

    const hashStyle = profile
        ? getHashColorStyle(profile.name || "C")
        : { backgroundColor: "", color: "" };

    const { filters, activeFilterCount, applyFilters, clearFilters, typeOptions } =
        statementProps;

    return (
        <div className="w-full max-w-5xl lg:max-w-6xl mx-auto flex flex-col gap-5 p-4 md:p-6 lg:p-8 lg:py-2 min-w-0">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] items-start gap-6 w-full min-w-0">
                {/* Coluna Esquerda: Extrato da Fatura Genérico */}
                <main className="min-w-0 w-full flex flex-col gap-3.5">
                    <CycleStatementDesktopView {...statementProps} />
                </main>

                {/* Coluna Direita: Sticky Sidebar com Perfil do Cartão + Filtros */}
                <aside className="w-full flex flex-col gap-5 lg:sticky lg:top-6 min-w-0">
                    {isLoadingProfile || !profile ? (
                        <CardProfileSkeleton />
                    ) : (
                        <ProfileCard isArchived={profile.isArchived}>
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

                                {/* Botões de Ação Rápida do Cartão */}
                            </ProfileCardContent>

                            <StatementFilterPanel
                                title="Filtros da fatura"
                                filters={filters}
                                activeFilterCount={activeFilterCount}
                                typeOptions={typeOptions}
                                onApply={applyFilters}
                                onClear={clearFilters}
                            />
                        </ProfileCard>
                    )}
                </aside>
            </div>

            <ArchiveCardModalViewDesktop {...archiveContext} />
            <RestoreCardModalViewDesktop {...restoreContext} />
        </div>
    );
}
