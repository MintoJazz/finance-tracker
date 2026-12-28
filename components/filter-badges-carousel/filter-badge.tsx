import * as React from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { FilterBadgeIcon, FilterBadgeOption } from "./types";

function renderBadgeIcon(icon: FilterBadgeIcon) {
    if (!icon) return null;

    if (React.isValidElement(icon)) {
        return icon;
    }

    if (
        typeof icon === "function" ||
        (typeof icon === "object" && icon !== null && "$$typeof" in icon)
    ) {
        const IconComponent = icon as React.ComponentType<{ className?: string }>;
        return <IconComponent className="size-3.5 shrink-0" />;
    }

    return icon as React.ReactNode;
}

interface FilterBadgeProps extends Omit<FilterBadgeOption, "key" | "onSelect"> {
    /** Elemento clicável (botão ou gatilho de popover) que envolve ícone e texto. */
    trigger?: React.ReactElement<{ className?: string; children?: React.ReactNode }>;
    className?: string;
}

/** Etiqueta de um filtro: ícone, texto e, se puder ser tirado, o "x". */
export function FilterBadge({
    label,
    prefix,
    icon,
    variant = "secondary",
    onRemove,
    removeAriaLabel,
    trigger,
    className,
}: FilterBadgeProps) {
    const content = (
        <>
            {icon && (
                <span className="inline-flex shrink-0 items-center justify-center opacity-80 [&_svg]:size-3.5">
                    {renderBadgeIcon(icon)}
                </span>
            )}
            {prefix && <span className="opacity-70 font-normal">{prefix}</span>}
            <span className="font-medium">{label}</span>
        </>
    );

    return (
        <Badge variant={variant} className={cn("h-7 gap-1.5 px-2.5 text-xs font-normal", className)}>
            {trigger
                ? React.cloneElement(trigger, {
                      className: cn(
                          "-ml-2.5 inline-flex h-7 cursor-pointer items-center gap-1.5 pl-2.5 outline-none focus-visible:underline",
                          !onRemove && "-mr-2.5 pr-2.5",
                          trigger.props.className
                      ),
                      children: content,
                  })
                : content}
            {onRemove && (
                <button
                    type="button"
                    onClick={onRemove}
                    aria-label={
                        removeAriaLabel ??
                        `Remover filtro${typeof label === "string" ? ` ${label}` : ""}`
                    }
                    className="ml-0.5 -mr-1 inline-flex size-4 shrink-0 items-center justify-center rounded-full opacity-70 transition-opacity hover:opacity-100 hover:bg-foreground/10 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                    <X className="size-3" />
                </button>
            )}
        </Badge>
    );
}
