import { Skeleton } from "@/components/ui/skeleton";

/** Carregamento da diferença e dos dois lados. */
export function SimulationSkeleton() {
    return (
        <div aria-busy className="flex flex-col gap-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
        </div>
    );
}
