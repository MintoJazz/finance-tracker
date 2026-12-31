import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SideDrawer } from "@/components/side-drawer";
import { CardContent } from "@/components/ui/card";
import { RecurrenceList } from "@/features/agreements-planner/components/recurrence-list";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { RECURRENCES_HREF } from "@/lib/routes";
import { formatEnabledCount, RECURRENCES_EMPTY, RECURRENCES_ERROR, type RecurrencesSlice } from "./types";

interface Props {
    recurrences: RecurrencesSlice;
    isOpen: boolean;
    onClose: () => void;
}

/** Drawer com todas as recorrências, o interruptor de cada uma e o atalho para a tela delas. */
export function RecurrencesDesktop({ recurrences: { items, onSetEnabled, onRetry }, isOpen, onClose }: Props) {
    return (
        <SideDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Recorrências na projeção"
            description={items && items.length > 0 ? formatEnabledCount(items) : undefined}
            flush
            footer={
                <Link
                    href={RECURRENCES_HREF}
                    className="flex min-h-8 flex-1 items-center justify-center gap-1.5 rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                    Ver todas as recorrências
                    <ArrowRight aria-hidden className="size-3.5" />
                </Link>
            }
        >
            {!items ? (
                <CardContent>
                    <SectionError message={RECURRENCES_ERROR} onRetry={onRetry} />
                </CardContent>
            ) : items.length === 0 ? (
                <CardContent className="text-xs text-muted-foreground">{RECURRENCES_EMPTY}</CardContent>
            ) : (
                <RecurrenceList items={items} onSetEnabled={onSetEnabled} />
            )}
        </SideDrawer>
    );
}
