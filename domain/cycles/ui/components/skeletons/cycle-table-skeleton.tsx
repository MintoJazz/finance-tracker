import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Carregamento da tabela de ciclos, com as mesmas três colunas. */
export function CycleTableSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
    return (
        <div
            role="status"
            aria-label="Carregando ciclos"
            className={cn("overflow-hidden rounded-md border divide-y divide-border", className)}
        >
            <div className="flex h-10 items-center justify-between px-2">
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-12" />
            </div>
            {Array.from({ length: rows }, (_, index) => (
                <div key={index} className="flex items-center justify-between gap-4 px-2 py-2.5">
                    <div className="flex items-center gap-3">
                        <Skeleton className="size-8 rounded-md" />
                        <div className="flex flex-col gap-1.5">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-40" />
                        </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Skeleton className="h-4 w-16 rounded-full" />
                        <Skeleton className="h-3 w-24" />
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-3 w-24" />
                    </div>
                </div>
            ))}
        </div>
    );
}
