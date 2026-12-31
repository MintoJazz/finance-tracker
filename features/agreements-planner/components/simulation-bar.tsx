import type { ComponentProps } from "react";
import { ChevronUp, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import { cn } from "@/lib/utils";

const FOCUS_CLASS =
    "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/60 dark:focus-visible:ring-ring";

interface Props extends ComponentProps<"button"> {
    countLabel: string;
    /** `null` antes do primeiro cálculo. */
    difference: number | null;
    hasError: boolean;
    isLoading: boolean;
    /** Desmarca todos os ciclos. */
    onClear: () => void;
}

/**
 * Pill da simulação no celular, logo acima da ilha de ações (`--action-island-height`): o X desmarca tudo
 * e o restante, que recebe as props do gatilho, abre a gaveta.
 */
export function SimulationBar({ countLabel, difference, hasError, isLoading, onClear, className, ...props }: Props) {
    return (
        <div
            role="group"
            aria-label="Simulação"
            className="fixed inset-x-3 bottom-[calc(1.375rem+var(--action-island-height)+env(safe-area-inset-bottom,0px))] z-40 flex h-11.5 overflow-hidden rounded-full border border-border bg-popover text-popover-foreground shadow-lg motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4"
        >
            <button
                type="button"
                aria-label="Limpar seleção"
                onClick={onClear}
                className={cn(
                    "flex w-11.5 shrink-0 items-center justify-center rounded-l-full text-muted-foreground hover:bg-muted",
                    FOCUS_CLASS,
                )}
            >
                <X aria-hidden className="size-4.5" />
            </button>
            <button
                type="button"
                {...props}
                className={cn(
                    "flex min-w-0 flex-1 items-center gap-2.5 rounded-r-full pr-4 text-left text-sm hover:bg-muted",
                    FOCUS_CLASS,
                    className,
                )}
            >
                <span className="sr-only">Ver simulação: </span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{countLabel}</span>
                <span aria-live="polite" className="shrink-0 font-semibold">
                    {hasError ? (
                        <span className="text-destructive">Erro ao simular</span>
                    ) : difference === null ? (
                        <>
                            <span className="sr-only">Calculando</span>
                            <Skeleton className="h-3 w-20" />
                        </>
                    ) : (
                        <span className={cn("font-mono tabular-nums transition-opacity", isLoading && "opacity-60")}>
                            <span className="sr-only">Diferença </span>
                            {formatDifference(difference)}
                        </span>
                    )}
                </span>
                <ChevronUp aria-hidden className="size-4.5 shrink-0" />
            </button>
        </div>
    );
}
