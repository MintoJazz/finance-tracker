"use client";

import { ErrorView } from "@/components/error-view";
import { HorizonNavigatorDesktop } from "@/domain/cycles/ui/blocks/horizon-navigator/desktop";
import { CycleTable } from "@/domain/cycles/ui/components/cycle-table";
import type { InstallmentParcelsSlice } from "./types";

export function InstallmentParcelsDesktop({ parcels }: { parcels: InstallmentParcelsSlice }) {
    const { data, error, isLoading, onNavigateOffset } = parcels;

    if (!data) {
        return <ErrorView title="Erro ao carregar parcelas" error={error ?? "Não foi possível carregar as parcelas."} />;
    }

    return (
        <>
            <HorizonNavigatorDesktop
                horizon={data.horizon}
                onPrev={() => onNavigateOffset(data.horizon.prevOffset)}
                onNext={() => onNavigateOffset(data.horizon.nextOffset)}
                isLoading={isLoading}
            />
            <CycleTable items={data.cycles} isLoading={isLoading} titleHeader="Parcela" />
        </>
    );
}
