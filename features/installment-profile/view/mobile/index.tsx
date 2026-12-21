"use client";

import { useState } from "react";
import { ErrorView } from "@/components/error-view";
import { useGlobalActions } from "@/components/global-actions";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleItemActionsDrawer } from "@/domain/cycles/ui/blocks/cycle-item-drawer";
import { CycleList } from "@/domain/cycles/ui/components/cycle-list";
import { HorizonNavigatorMobile } from "@/domain/cycles/ui/blocks/horizon-navigator/mobile";
import { InstallmentProfileCard } from "@/features/installment-profile/components/installment-profile-card";
import { INSTALLMENT_PROFILE_ACTIONS } from "@/modules/installments/ui/menu-actions";
import type { InstallmentProfileProps } from "@/features/installment-profile/view/types";

export default function InstallmentProfileViewMobile({
    installment,
    cycles,
    cyclesError,
    actionContext,
    isLoadingCycles,
    onNavigateOffset,
    isVisible,
    onToggleVisibility,
}: InstallmentProfileProps) {
    const [activeCycle, setActiveCycle] = useState<CycleListItem | null>(null);

    useGlobalActions(INSTALLMENT_PROFILE_ACTIONS, {
        context: { ...actionContext, item: installment },
    });

    return (
        <div className="w-full flex flex-col divide-y divide-border/60 pb-12">
            <InstallmentProfileCard
                installment={installment}
                isVisible={isVisible}
                onToggleVisibility={onToggleVisibility}
                className="rounded-none border-0 shadow-none"
            />

            {cycles ? (
                <>
                    <HorizonNavigatorMobile
                        horizon={cycles.horizon}
                        onPrev={() => onNavigateOffset(cycles.horizon.prevOffset)}
                        onNext={() => onNavigateOffset(cycles.horizon.nextOffset)}
                        isLoading={isLoadingCycles}
                    />
                    <CycleList
                        items={cycles.cycles}
                        isLoading={isLoadingCycles}
                        onSelectItem={setActiveCycle}
                    />
                </>
            ) : (
                <div className="p-4">
                    <ErrorView title="Erro ao carregar parcelas" error={cyclesError ?? "Não foi possível carregar as parcelas."} />
                </div>
            )}

            <CycleItemActionsDrawer
                item={activeCycle}
                amountLabel="Valor da parcela"
                onOpenChange={(open) => {
                    if (!open) setActiveCycle(null);
                }}
            />
        </div>
    );
}
