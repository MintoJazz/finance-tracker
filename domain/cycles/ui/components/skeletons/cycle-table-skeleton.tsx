import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Carregamento da tabela de ciclos, com as mesmas três colunas, na mesma ordem e proporção. */
export function CycleTableSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
    return (
        <div
            role="status"
            aria-label="Carregando ciclos"
            className={cn("overflow-hidden rounded-md border divide-y divide-border", className)}
        >
            <div className="grid h-10 grid-cols-[1fr_2fr_1fr] items-center gap-4 px-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="ml-auto h-4 w-12" />
            </div>
            {Array.from({ length: rows }, (_, index) => (
                <div key={index} className="grid grid-cols-[1fr_2fr_1fr] items-center gap-4 px-2 py-2.5">
                    <div className="flex flex-col gap-1.5">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                    <div className="flex min-w-0 items-center gap-3">
                        <Skeleton className="size-8 shrink-0 rounded-md" />
                        <div className="flex min-w-0 flex-col gap-1.5">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-40" />
                        </div>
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
