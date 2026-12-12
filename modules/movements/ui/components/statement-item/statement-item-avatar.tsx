import React from "react";
import { cn } from "@/lib/utils";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { getCategoryTheme } from "../category-badge";
import { CategoryIcon } from "../category-badge/category-icon";
import { resolveAvatarAppearance } from "../../themes/statement-item";

interface StatementItemAvatarProps {
    item: MovementListItem;
    size?: "sm" | "md" | "lg" | "xl";
    className?: string;
}

const SIZE_CLASSES = {
    sm: "size-7 min-w-7 text-xs rounded-lg",
    md: "size-8 min-w-8 text-sm rounded-md",
    lg: "size-10 min-w-10 text-base rounded-lg",
    xl: "size-12 min-w-12 text-base rounded-[12px]",
} as const;

const ICON_SIZES = { sm: 14, md: 16, lg: 20, xl: 24 } as const;

export function StatementItemAvatar({ item, size = "md", className }: StatementItemAvatarProps) {
    const sizeClasses = SIZE_CLASSES[size];
    const iconSize = ICON_SIZES[size];
    const semantic = resolveAvatarAppearance(item);
    const { appearance } = item.counterpart;

    if (!semantic) {
        const { palette, style } = getCategoryTheme(appearance?.color);
        return (
            <div
                style={style}
                className={cn(
                    "flex items-center justify-center shrink-0 transition-colors",
                    palette ? cn(palette.bg, palette.text) : !style && "bg-muted/70 text-foreground",
                    sizeClasses,
                    className
                )}
            >
                <CategoryIcon name={appearance?.icon} size={iconSize} />
            </div>
        );
    }

    const Icon = semantic.icon;
    return (
        <div
            className={cn("flex items-center justify-center shrink-0", semantic.className, sizeClasses, className)}
            title={semantic.title}
        >
            <Icon size={iconSize} />
        </div>
    );
}
