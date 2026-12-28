import type { ComponentType, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/components/ui/badge";

export type FilterBadgeIcon =
    | LucideIcon
    | ComponentType<{ className?: string }>
    | ReactNode;

export interface FilterBadgeOption<TKey extends string = string> {
    key: TKey;
    label: ReactNode;
    prefix?: ReactNode;
    icon?: FilterBadgeIcon;
    variant?: VariantProps<typeof badgeVariants>["variant"];
    /** Sem ela, a etiqueta não tem "x" (filtro ainda não aplicado). */
    onRemove?: () => void;
    removeAriaLabel?: string;
    /** Toque na etiqueta: abre a escolha do filtro. */
    onSelect?: () => void;
    selectAriaLabel?: string;
}

export interface FilterBadgesCount {
    shown: number;
    total: number;
}

export interface FilterBadgesCarouselProps<TKey extends string = string> {
    items: FilterBadgeOption<TKey>[];
    onClearAll?: () => void;
    clearAllLabel?: string;
    variant?: VariantProps<typeof badgeVariants>["variant"];
    className?: string;
    itemClassName?: string;
    /** Contagem "x de total" exibida como último item; mantém o carrossel visível sem filtros. */
    count?: FilterBadgesCount;
}

