import { ChevronDown } from "lucide-react";
import { MobileListSection } from "@/components/mobile-list";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { PLANNER_GROUP_LABELS } from "@/features/agreements-planner/components/filters";
import type { CycleGroupProps } from "./cycle-group";

/** Mobile: o grupo é a faixa da lista, a mesma do dia no extrato, com as linhas logo abaixo. */
export function CycleGroupMobile({ group, count, isOpen, onOpenChange, children }: CycleGroupProps) {
    const title = `${PLANNER_GROUP_LABELS[group]} • ${count}`;

    if (group !== "DONE") {
        return (
            <section>
                <MobileListSection>
                    <h2>{title}</h2>
                </MobileListSection>
                {children}
            </section>
        );
    }

    return (
        <Collapsible open={isOpen} onOpenChange={onOpenChange} render={<section />}>
            <MobileListSection>
                <h2>
                    {/* A faixa é baixa para o dedo: a área de toque passa dela. */}
                    <CollapsibleTrigger className="group relative flex w-full cursor-pointer items-center rounded-sm text-left outline-none after:absolute after:-inset-x-3 after:-inset-y-3 focus-visible:ring-2 focus-visible:ring-ring/50">
                        <span className="flex-1">{title}</span>
                        <ChevronDown
                            aria-hidden
                            className="size-4 transition-transform group-data-panel-open:rotate-180"
                        />
                    </CollapsibleTrigger>
                </h2>
            </MobileListSection>
            <CollapsibleContent>{children}</CollapsibleContent>
        </Collapsible>
    );
}
