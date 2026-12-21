import { ArrowRight } from "lucide-react";
import { formatCivilDate } from "@/lib/formatters";

/** "antes → depois" de uma data civil. */
export function DateChange({ from, to }: { from: string; to: string }) {
    return (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <span className="text-muted-foreground font-normal">{formatCivilDate(from)}</span>
            <ArrowRight className="size-3 text-muted-foreground" />
            <strong>{formatCivilDate(to)}</strong>
        </span>
    );
}
