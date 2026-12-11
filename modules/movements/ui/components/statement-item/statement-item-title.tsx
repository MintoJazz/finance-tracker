import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { StatementItemSubtitle } from "./statement-item-subtitle";

/** Título do lançamento, selo de estorno e contraparte: igual na lista e na tabela. */
export function StatementItemTitle({ item }: { item: MovementListItem }) {
    return (
        <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
                <span
                    className={cn(
                        "truncate font-medium text-foreground text-sm",
                        item.isReversed && "line-through text-muted-foreground"
                    )}
                    title={item.title}
                >
                    {item.title}
                </span>
                {item.isReversed && (
                    <Badge
                        variant="outline"
                        className="text-[10px] text-muted-foreground border-dashed shrink-0"
                    >
                        Estornada
                    </Badge>
                )}
            </div>
            <StatementItemSubtitle counterpart={item.counterpart} />
        </div>
    );
}
