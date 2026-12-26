"use client";

import * as React from "react";
import { Check, Plus, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface IntentOffer {
    key: string;
    label: string;
    description?: string;
    icon: LucideIcon;
    active: boolean;
}

/** As opções adicionais do passo atual, como pílulas: ligar ou desligar uma intenção. */
export function IntentOffers({ offers, onToggle, className }: { offers: readonly IntentOffer[]; onToggle: (key: string) => void; className?: string }) {
    if (offers.length === 0) return null;

    return (
        <div
            data-vaul-no-drag=""
            data-swipe-ignore=""
            data-base-ui-swipe-ignore=""
            style={{ touchAction: "pan-x" }}
            aria-label="Opções adicionais do passo"
            className={cn("flex select-none items-center gap-1.5 overflow-x-auto px-0.5 py-1 no-scrollbar", className)}
        >
            <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-medium text-muted-foreground">
                <Sparkles className="size-3 text-primary/80" />
                Opções:
            </span>
            {offers.map(({ key, label, description, icon: Icon, active }) => (
                <button
                    key={key}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => onToggle(key)}
                    aria-pressed={active}
                    title={description}
                    className={cn(
                        "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                            ? "border-primary bg-primary/12 font-semibold text-primary shadow-2xs"
                            : "border-dashed border-border bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground",
                    )}
                >
                    {active ? <Check className="size-3.5 shrink-0" /> : <Icon className="size-3.5 shrink-0" />}
                    <span>{label}</span>
                    {!active && <Plus className="sr-only" />}
                </button>
            ))}
        </div>
    );
}
