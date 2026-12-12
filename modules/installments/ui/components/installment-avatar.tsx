import { cn } from "@/lib/utils";
import { getCategoryTheme } from "@/modules/movements/ui/components/category-badge";
import { CategoryIcon } from "@/modules/movements/ui/components/category-badge/category-icon";
import {
    isInstallmentPaid,
    type InstallmentListItem,
} from "@/modules/installments/models/schemas/installment-item.schema";

export interface InstallmentAvatarProps {
    item: Pick<
        InstallmentListItem,
        "icon" | "color" | "category" | "paidInstallments" | "totalInstallments"
    >;
    size?: "sm" | "md" | "lg" | "xl";
    className?: string;
}

const SIZE_CLASSES = {
    sm: "size-7 min-w-7 rounded-lg",
    md: "size-8 min-w-8 rounded-md",
    lg: "size-10 min-w-10 rounded-lg",
    xl: "size-12 min-w-12 rounded-[12px]",
} as const;

const ICON_SIZES = {
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
} as const;

/**
 * Avatar do parcelamento com o ícone e a paleta de cor da categoria.
 */
export function InstallmentAvatar({
    item,
    size = "md",
    className,
}: InstallmentAvatarProps) {
    const color = item.category?.color ?? item.color;
    const icon = item.category?.icon ?? item.icon;
    const { palette, style: colorStyle } = getCategoryTheme(color);

    return (
        <div
            style={colorStyle}
            className={cn(
                "flex shrink-0 items-center justify-center transition-colors",
                palette
                    ? cn(palette.bg, palette.text)
                    : !colorStyle && "bg-muted/70 text-muted-foreground",
                SIZE_CLASSES[size],
                isInstallmentPaid(item) && "opacity-60",
                className
            )}
        >
            <CategoryIcon name={icon} size={ICON_SIZES[size]} />
        </div>
    );
}
