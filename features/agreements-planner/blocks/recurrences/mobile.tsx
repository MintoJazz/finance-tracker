"use client";

import { DrawerList } from "@/components/drawer-list";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { RecurrenceList } from "@/features/agreements-planner/components/recurrence-list";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { formatEnabledCount, RECURRENCES_EMPTY, RECURRENCES_ERROR, type RecurrencesSlice } from "./types";

interface Props {
    recurrences: RecurrencesSlice;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

/** Gaveta com o interruptor de cada recorrência, aberta pelas ações da tela. */
export function RecurrencesMobile({ recurrences: { items, onSetEnabled, onRetry }, open, onOpenChange }: Props) {
    return (
        <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>Recorrências na projeção</DrawerTitle>
                    <DrawerDescription>
                        {items && `${formatEnabledCount(items)}. `}Desligar tira do planner os ciclos ainda não lançados.
                    </DrawerDescription>
                </DrawerHeader>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                    {!items ? (
                        <SectionError message={RECURRENCES_ERROR} onRetry={onRetry} />
                    ) : items.length === 0 ? (
                        <p className="text-xs text-muted-foreground">{RECURRENCES_EMPTY}</p>
                    ) : (
                        <DrawerList>
                            <RecurrenceList items={items} onSetEnabled={onSetEnabled} />
                        </DrawerList>
                    )}
                </div>
            </DrawerContent>
        </Drawer>
    );
}
