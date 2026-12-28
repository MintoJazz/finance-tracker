import Link from "next/link";
import { ArrowRight, Repeat } from "lucide-react";
import { ProfileCard } from "@/components/profile-card";
import { RecurrenceList } from "@/features/agreements-planner/components/recurrence-list";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { formatEnabledCount, RECURRENCES_EMPTY, RECURRENCES_ERROR, type RecurrencesSlice } from "./types";

/** Cartão da lateral: todas as recorrências, com o interruptor de cada uma, e o atalho para a tela delas. */
export function RecurrencesDesktop({ recurrences: { items, onSetEnabled, onRetry } }: { recurrences: RecurrencesSlice }) {
    return (
        <ProfileCard>
            <section aria-label="Recorrências na projeção">
                <header className="flex items-center gap-2 border-b border-border bg-muted/30 px-3 py-2.5">
                    <Repeat aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    <h2 className="flex-1 text-sm font-medium">Recorrências</h2>
                    {items && <span className="text-xs text-muted-foreground">{formatEnabledCount(items)}</span>}
                </header>
                {!items ? (
                    <div className="p-3">
                        <SectionError message={RECURRENCES_ERROR} onRetry={onRetry} />
                    </div>
                ) : items.length === 0 ? (
                    <p className="p-3 text-xs text-muted-foreground">{RECURRENCES_EMPTY}</p>
                ) : (
                    <RecurrenceList items={items} onSetEnabled={onSetEnabled} />
                )}
                <Link
                    href="/recurrences"
                    className="flex items-center justify-center gap-1.5 border-t border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:bg-muted/50"
                >
                    Ver todas as recorrências
                    <ArrowRight aria-hidden className="size-3.5" />
                </Link>
            </section>
        </ProfileCard>
    );
}
