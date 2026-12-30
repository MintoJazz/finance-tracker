import type { ComponentProps } from "react";
import { ChevronUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import { cn } from "@/lib/utils";

interface Props extends ComponentProps<"button"> {
    countLabel: string;
    /** `null` antes do primeiro cálculo. */
    difference: number | null;
    hasError: boolean;
    isLoading: boolean;
}

/**
 * Rodapé da simulação no mobile, que abre a gaveta dela. Fica na linha do botão "Ações", no lado oposto,
 * com a mesma altura e a mesma distância da borda; a direita reserva a largura dele aberto.
 */
export function SimulationBar({ countLabel, difference, hasError, isLoading, className, ...props }: Props) {
    return (
        <button
            type="button"
            {...props}
            className={cn(
                "fixed right-37 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-4 z-40",
                "flex h-12 cursor-pointer items-center gap-2 rounded-full border border-border bg-card/85 pr-3 pl-4 text-left text-card-foreground shadow-sm backdrop-blur-md",
                "outline-none focus-visible:ring-2 focus-visible:ring-foreground/60 dark:focus-visible:ring-ring",
                className,
            )}
        >
            <span className="min-w-0 flex-1">
                <span className="sr-only">Ver simulação: </span>
                <span className="block truncate text-[11px] leading-4 text-muted-foreground">{countLabel}</span>
                <span aria-live="polite" className="block truncate text-sm leading-5 font-semibold">
                    {hasError ? (
                        <span className="text-destructive">Erro ao simular</span>
                    ) : difference === null ? (
                        <>
                            <span className="sr-only">Calculando</span>
                            <Skeleton className="my-1 h-3 w-20" />
                        </>
                    ) : (
                        <span className={cn("font-mono tabular-nums transition-opacity", isLoading && "opacity-60")}>
                            <span className="sr-only">Diferença </span>
                            {formatDifference(difference)}
                        </span>
                    )}
                </span>
            </span>
            <ChevronUp aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
    );
}
