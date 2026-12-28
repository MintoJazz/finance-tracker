import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { PLANNER_GROUP_LABELS } from "@/features/agreements-planner/components/filters";
import type { PlannerGroup } from "@/features/agreements-planner/schemas/planner-group.schema";
import { cn } from "@/lib/utils";

interface Props {
    group: PlannerGroup;
    count: number;
    /** Só Concluídos abre e fecha. */
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    headerClassName?: string;
    children: ReactNode;
}

/** Título do grupo com a quantidade de ciclos e a lista dele. */
export function CycleGroup({ group, count, isOpen, onOpenChange, headerClassName, children }: Props) {
    const title = (
        <>
            {PLANNER_GROUP_LABELS[group]}
            <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">{count}</span>
        </>
    );

    if (group !== "DONE") {
        return (
            <section className="flex flex-col gap-2">
                <h2 className={cn("text-sm font-medium", headerClassName)}>{title}</h2>
                {children}
            </section>
        );
    }

    return (
        <Collapsible open={isOpen} onOpenChange={onOpenChange} className="flex flex-col gap-2" render={<section />}>
            <h2 className={cn("text-sm font-medium", headerClassName)}>
                <CollapsibleTrigger className="group flex min-h-8 w-full cursor-pointer items-center rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
                    <span className="flex-1">{title}</span>
                    <ChevronDown
                        aria-hidden
                        className="size-4 text-muted-foreground transition-transform group-data-panel-open:rotate-180"
                    />
                </CollapsibleTrigger>
            </h2>
            <CollapsibleContent>{children}</CollapsibleContent>
        </Collapsible>
    );
}
