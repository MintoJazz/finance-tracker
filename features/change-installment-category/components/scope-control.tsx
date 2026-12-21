"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import type { InstallmentCategoryScope } from "@/features/change-installment-category/schemas/change-installment-category.schema";

interface Props {
    value: InstallmentCategoryScope;
    onChange: (value: InstallmentCategoryScope) => void;
    openCount: number;
    totalInstallments: number;
    /** `dialog` (desktop) é mais compacto que `drawer` (mobile). */
    variant: "dialog" | "drawer";
}

const VARIANT = {
    dialog: { group: "gap-2", card: "rounded-lg p-3", openOnly: "Altera {n} {parcelas} e preserva a categoria nas consolidadas." },
    drawer: { group: "gap-2.5", card: "rounded-xl p-3.5", openOnly: "Altera {n} {parcelas} e preserva as consolidadas." },
} as const;

/** Escolha entre reclassificar só as parcelas em aberto ou todo o parcelamento. */
export function ScopeControl({ value, onChange, openCount, totalInstallments, variant }: Props) {
    const hasOpenParcels = openCount > 0;
    const theme = VARIANT[variant];
    const prefix = variant === "drawer" ? "mobile-" : "";
    const openLabel = theme.openOnly
        .replace("{n}", String(openCount))
        .replace("{parcelas}", openCount === 1 ? "parcela em aberto" : "parcelas em aberto");

    const cardClass = (active: boolean) =>
        cn(
            "flex items-start gap-3 border cursor-pointer transition-colors",
            theme.card,
            active ? "border-primary bg-primary/5" : "border-border/70 hover:bg-muted/30",
        );

    return (
        <RadioGroup
            value={value}
            onValueChange={(next) => onChange(next as InstallmentCategoryScope)}
            className={cn("flex flex-col", theme.group)}
        >
            {hasOpenParcels && (
                <label htmlFor={`${prefix}scope-open-only`} className={cardClass(value === "OPEN_ONLY")}>
                    <RadioGroupItem id={`${prefix}scope-open-only`} value="OPEN_ONLY" className="mt-0.5" />
                    <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-foreground">Aplicar apenas às parcelas em aberto</span>
                        <span className="text-xs text-muted-foreground">{openLabel}</span>
                    </div>
                </label>
            )}

            <label htmlFor={`${prefix}scope-all`} className={cardClass(value === "ALL")}>
                <RadioGroupItem id={`${prefix}scope-all`} value="ALL" className="mt-0.5" />
                <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">Aplicar a todo o parcelamento</span>
                    <span className="text-xs text-muted-foreground">
                        Reclassifica todas as {totalInstallments} {totalInstallments === 1 ? "parcela" : "parcelas"} (incluindo
                        consolidadas).
                    </span>
                </div>
            </label>
        </RadioGroup>
    );
}
