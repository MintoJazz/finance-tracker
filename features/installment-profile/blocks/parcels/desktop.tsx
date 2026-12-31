"use client";

import { ErrorView } from "@/components/error-view";
import { useRowDrawer } from "@/components/side-drawer";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleItemSideDrawer } from "@/domain/cycles/ui/blocks/cycle-item-drawer/desktop";
import { HorizonNavigatorDesktop } from "@/domain/cycles/ui/blocks/horizon-navigator/desktop";
import { CycleTable } from "@/domain/cycles/ui/components/cycle-table";
import type { InstallmentParcelsSlice } from "./types";

const NO_PARCELS: CycleListItem[] = [];
const getKey = (parcel: CycleListItem) => parcel.from;

/** Parcelas no centro; a escolhida abre no drawer ao lado. */
export function InstallmentParcelsDesktop({ parcels }: { parcels: InstallmentParcelsSlice }) {
    const { data, error, isLoading, basePath, onNavigateOffset } = parcels;
    const drawer = useRowDrawer({ items: data?.cycles ?? NO_PARCELS, getKey, basePath });

    if (!data) {
        return <ErrorView title="Erro ao carregar parcelas" error={error ?? "Não foi possível carregar as parcelas."} />;
    }

    return (
        <>
            {/* Com todas as parcelas na tela, não há para onde navegar. */}
            {data.horizon.hasPagination === false ? (
                <h3 className="text-sm font-semibold">
                    Parcelas <span className="font-normal text-muted-foreground tabular-nums">{data.cycles.length}</span>
                </h3>
            ) : (
                <HorizonNavigatorDesktop
                    horizon={data.horizon}
                    onPrev={() => onNavigateOffset(data.horizon.prevOffset)}
                    onNext={() => onNavigateOffset(data.horizon.nextOffset)}
                    isLoading={isLoading}
                />
            )}
            <CycleTable
                items={data.cycles}
                isLoading={isLoading}
                titleHeader="Parcela"
                onSelectItem={drawer.onOpen}
                isRowActive={drawer.isRowOpen}
            />
            {drawer.item && (
                <CycleItemSideDrawer
                    key={drawer.key}
                    item={drawer.item}
                    title="Parcela"
                    amountLabel="Valor da parcela"
                    isOpen={drawer.isOpen}
                    onClose={drawer.onClose}
                />
            )}
        </>
    );
}
