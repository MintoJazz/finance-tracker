"use client";

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { RecurrencePicker } from "@/features/agreements-planner/components/recurrence-picker";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { formatEnabledCount, RECURRENCES_ERROR, type RecurrencesSlice } from "./types";

interface Props {
    recurrences: RecurrencesSlice;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

/** Gaveta com as recorrências para marcar, aberta pelas ações da tela. */
export function RecurrencesMobile({ recurrences: { items, onSetEnabled, onRetry }, open, onOpenChange }: Props) {
    return (
        <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>Recorrências na projeção</DrawerTitle>
                    <DrawerDescription>
                        {items && `${formatEnabledCount(items)}. `}Desmarcar tira do planner os ciclos ainda não lançados.
                    </DrawerDescription>
                </DrawerHeader>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                    {items ? (
                        <RecurrencePicker items={items} onSetEnabled={onSetEnabled} />
                    ) : (
                        <SectionError message={RECURRENCES_ERROR} onRetry={onRetry} />
                    )}
                </div>
            </DrawerContent>
        </Drawer>
    );
}
