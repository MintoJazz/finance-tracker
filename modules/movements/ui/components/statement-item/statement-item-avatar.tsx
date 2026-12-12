import React from "react";
import { EntityAvatar } from "@/components/entity-avatar";
import { cn } from "@/lib/utils";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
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

    if (!semantic) {
        return <EntityAvatar {...item.links[0].target} size={size} className={className} />;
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
