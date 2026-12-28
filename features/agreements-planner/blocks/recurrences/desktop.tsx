"use client";

import { ChevronDown } from "lucide-react";
import { ProfileCard } from "@/components/profile-card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { formatEnabledCount, RecurrenceSwitches } from "@/features/agreements-planner/components/recurrence-switches";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { RECURRENCES_ERROR, type RecurrencesSlice } from "./types";

/** Cartão da lateral com os interruptores das recorrências; começa fechado. */
export function RecurrencesDesktop({ recurrences: { items, onSetEnabled, onRetry } }: { recurrences: RecurrencesSlice }) {
    return (
        <ProfileCard>
            <Collapsible>
                <CollapsibleTrigger className="group flex min-h-12 w-full cursor-pointer items-center gap-2 px-4 text-left outline-none focus-visible:bg-muted/50">
                    <span className="flex-1 text-sm font-medium">Recorrências</span>
                    {items && <span className="text-xs text-muted-foreground">{formatEnabledCount(items)}</span>}
                    <ChevronDown
                        aria-hidden
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open:rotate-180"
                    />
                </CollapsibleTrigger>
                <CollapsibleContent>
                    <div className="max-h-96 overflow-y-auto border-t border-border px-4 py-2">
                        {items ? (
                            <RecurrenceSwitches items={items} onSetEnabled={onSetEnabled} />
                        ) : (
                            <SectionError message={RECURRENCES_ERROR} onRetry={onRetry} />
                        )}
                    </div>
                </CollapsibleContent>
            </Collapsible>
        </ProfileCard>
    );
}
