import { MobileList, MobileListRow } from "@/components/mobile-list";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Carregamento da lista mobile: a própria `MobileListRow`, para não haver salto quando os dados chegam.
 * Linha × painel: o mapa é o da linha real, em `../cycle-list/item.tsx`.
 */
export function CycleListSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
    return (
        <MobileList className={className} role="status" aria-label="Carregando ciclos">
            {Array.from({ length: rows }, (_, index) => (
                <MobileListRow
                    key={index}
                    media={<Skeleton className="size-8 rounded-md" />}
                    title={<Skeleton className="my-[3px] h-3.5 w-32" />}
                    meta={<Skeleton className="my-0.5 h-3 w-20" />}
                    value={<Skeleton className="my-[3px] ml-auto h-3.5 w-20" />}
                    caption={<Skeleton className="h-4 w-16 rounded-full" />}
                />
            ))}
        </MobileList>
    );
}
