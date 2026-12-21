"use client";

import { useState } from "react";
import { ErrorView } from "@/components/error-view";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleItemActionsDrawer } from "@/domain/cycles/ui/blocks/cycle-item-drawer";
import { HorizonNavigatorMobile } from "@/domain/cycles/ui/blocks/horizon-navigator/mobile";
import { CycleList } from "@/domain/cycles/ui/components/cycle-list";
import type { InstallmentParcelsSlice } from "./types";

export function InstallmentParcelsMobile({ parcels }: { parcels: InstallmentParcelsSlice }) {
    const { data, error, isLoading, onNavigateOffset } = parcels;
    const [activeCycle, setActiveCycle] = useState<CycleListItem | null>(null);

    if (!data) {
        return (
            <div className="p-4">
                <ErrorView title="Erro ao carregar parcelas" error={error ?? "Não foi possível carregar as parcelas."} />
            </div>
        );
    }

    return (
        <>
            <HorizonNavigatorMobile
                horizon={data.horizon}
                onPrev={() => onNavigateOffset(data.horizon.prevOffset)}
                onNext={() => onNavigateOffset(data.horizon.nextOffset)}
                isLoading={isLoading}
            />
            <CycleList items={data.cycles} isLoading={isLoading} onSelectItem={setActiveCycle} />

            <CycleItemActionsDrawer
                item={activeCycle}
                amountLabel="Valor da parcela"
                onOpenChange={(open) => {
                    if (!open) setActiveCycle(null);
                }}
            />
        </>
    );
}
