"use client";

import { ErrorView } from "@/components/error-view";
import { useGlobalActions } from "@/components/global-actions";
import { CycleTable } from "@/domain/cycles/ui/components/cycle-table";
import { HorizonNavigatorDesktop } from "@/domain/cycles/ui/blocks/horizon-navigator/desktop";
import { InstallmentProfileCard } from "@/features/installment-profile/components/installment-profile-card";
import { INSTALLMENT_PROFILE_ACTIONS } from "@/modules/installments/ui/menu-actions";
import type { InstallmentProfileProps } from "@/features/installment-profile/view/types";

export default function InstallmentProfileViewDesktop({
    installment,
    cycles,
    cyclesError,
    actionContext,
    isLoadingCycles,
    onNavigateOffset,
    isVisible,
    onToggleVisibility,
}: InstallmentProfileProps) {
    useGlobalActions(INSTALLMENT_PROFILE_ACTIONS, {
        context: { ...actionContext, item: installment },
    });

    return (
        <div className="w-full max-w-5xl lg:max-w-6xl mx-auto flex flex-col gap-5 p-4 md:p-6 lg:p-8 lg:py-2 min-w-0">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] items-start gap-6 w-full min-w-0">
                <main className="min-w-0 w-full flex flex-col gap-3.5">
                    {cycles ? (
                        <>
                            <HorizonNavigatorDesktop
                                horizon={cycles.horizon}
                                onPrev={() => onNavigateOffset(cycles.horizon.prevOffset)}
                                onNext={() => onNavigateOffset(cycles.horizon.nextOffset)}
                                isLoading={isLoadingCycles}
                            />
                            <CycleTable
                                items={cycles.cycles}
                                isLoading={isLoadingCycles}
                                titleHeader="Parcela"
                            />
                        </>
                    ) : (
                        <ErrorView title="Erro ao carregar parcelas" error={cyclesError ?? "Não foi possível carregar as parcelas."} />
                    )}
                </main>

                <aside className="w-full lg:sticky lg:top-6 min-w-0">
                    <InstallmentProfileCard
                        installment={installment}
                        isVisible={isVisible}
                        onToggleVisibility={onToggleVisibility}
                    />
                </aside>
            </div>
        </div>
    );
}
