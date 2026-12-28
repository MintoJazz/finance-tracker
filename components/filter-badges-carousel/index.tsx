"use client";

import * as React from "react";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    type CarouselApi,
} from "@/components/ui/carousel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FilterBadge } from "./filter-badge";
import type { FilterBadgesCarouselProps } from "./types";

/**
 * Carrossel horizontal genérico para exibição e remoção rápida de filtros em formato de badges.
 * Oculta-se automaticamente quando não há itens ativos.
 */
export function FilterBadgesCarousel<TKey extends string = string>({
    items,
    onClearAll,
    clearAllLabel = "Limpar filtros",
    variant = "secondary",
    className,
    itemClassName,
    count,
}: FilterBadgesCarouselProps<TKey>) {
    const [api, setApi] = React.useState<CarouselApi>();
    const isDraggingRef = React.useRef(false);
    const pointerStartRef = React.useRef<{ x: number; y: number } | null>(null);

    React.useEffect(() => {
        if (!api) return;

        const onScroll = () => {
            isDraggingRef.current = true;
        };

        const onPointerDown = () => {
            isDraggingRef.current = false;
        };

        const onPointerUp = () => {
            setTimeout(() => {
                isDraggingRef.current = false;
            }, 150);
        };

        api.on("scroll", onScroll);
        api.on("pointerDown", onPointerDown);
        api.on("pointerUp", onPointerUp);

        return () => {
            api.off("scroll", onScroll);
            api.off("pointerDown", onPointerDown);
            api.off("pointerUp", onPointerUp);
        };
    }, [api]);

    const handlePointerDown = (e: React.PointerEvent) => {
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
        isDraggingRef.current = false;
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!pointerStartRef.current) return;
        const dx = Math.abs(e.clientX - pointerStartRef.current.x);
        const dy = Math.abs(e.clientY - pointerStartRef.current.y);
        if (dx > 6 || dy > 6) {
            isDraggingRef.current = true;
        }
    };

    const handlePointerUp = () => {
        setTimeout(() => {
            isDraggingRef.current = false;
        }, 150);
        pointerStartRef.current = null;
    };

    // Arrastar o carrossel não aciona a etiqueta sob o dedo.
    const runUnlessDragging = (run: () => void) => {
        if (!isDraggingRef.current) run();
    };

    const showCount = !!count && count.total > 0;

    if (items.length === 0 && !showCount) {
        return null;
    }

    const carousel = (
        <Carousel
            setApi={setApi}
            opts={{
                dragFree: true,
                containScroll: "trimSnaps",
                align: "start",
                watchDrag: true,
            }}
            data-slot="filter-badges-carousel"
            data-base-ui-swipe-ignore=""
            data-swipe-ignore=""
            data-vaul-no-drag=""
            className={cn(
                "min-w-0 select-none",
                showCount ? "flex-1" : "w-full",
                !showCount && className
            )}
            aria-label="Filtros ativos"
        >
            <CarouselContent
                data-slot="filter-badges-carousel-content"
                data-base-ui-swipe-ignore=""
                data-swipe-ignore=""
                data-vaul-no-drag=""
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                style={{ touchAction: "pan-y" }}
                className="-ml-1.5 py-0.5 select-none touch-pan-y cursor-grab active:cursor-grabbing"
            >
                {items.map(({ key, onSelect, selectAriaLabel, onRemove, removeAriaLabel, ...badge }) => (
                    <CarouselItem
                        key={key}
                        className="basis-auto shrink-0 pl-1.5"
                        data-slot="filter-badges-carousel-item"
                        data-base-ui-swipe-ignore=""
                        data-swipe-ignore=""
                        data-vaul-no-drag=""
                        style={{ touchAction: "pan-y" }}
                    >
                        <FilterBadge
                            {...badge}
                            variant={badge.variant ?? variant}
                            className={itemClassName}
                            onRemove={onRemove && (() => runUnlessDragging(onRemove))}
                            removeAriaLabel={
                                removeAriaLabel ??
                                `Remover filtro ${typeof badge.label === "string" ? badge.label : key}`
                            }
                            trigger={
                                onSelect && (
                                    <button
                                        type="button"
                                        aria-haspopup="dialog"
                                        aria-label={selectAriaLabel}
                                        onClick={() => runUnlessDragging(onSelect)}
                                    />
                                )
                            }
                        />
                    </CarouselItem>
                ))}

                {onClearAll && items.filter(({ onRemove }) => onRemove).length > 1 && (
                    <CarouselItem
                        key="__clear_all__"
                        className="basis-auto shrink-0 pl-1.5"
                        data-slot="filter-badges-carousel-clear"
                        data-base-ui-swipe-ignore=""
                        data-swipe-ignore=""
                        data-vaul-no-drag=""
                        style={{ touchAction: "pan-y" }}
                    >
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => runUnlessDragging(onClearAll)}
                            className="h-7 rounded-full px-2.5 text-xs text-muted-foreground hover:text-foreground"
                        >
                            {clearAllLabel}
                        </Button>
                    </CarouselItem>
                )}

            </CarouselContent>
        </Carousel>
    );

    if (!showCount) return carousel;

    // Contagem fixa no fim do container; só os badges rolam.
    return (
        <div
            data-slot="filter-badges-carousel-root"
            className={cn("flex w-full min-w-0 items-center gap-2", className)}
        >
            {items.length > 0 ? carousel : <div className="flex-1" />}
            <span
                data-slot="filter-badges-carousel-count"
                className="shrink-0 whitespace-nowrap text-xs tabular-nums text-muted-foreground"
            >
                {count.shown} de {count.total}
            </span>
        </div>
    );
}

export { FilterBadge } from "./filter-badge";
export * from "./types";

