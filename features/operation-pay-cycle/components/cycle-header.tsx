import { EntityAvatar } from "@/components/entity-avatar";
import { formatCivilDate, formatOptionalMoney } from "@/lib/formatters";
import type { PayCycleSlice } from "@/domain/operations/models/pay-cycle.schema";

interface Props {
    preview: PayCycleSlice["preview"];
    /** Com a conta já lançada, o valor é o dela, e isto diz o que falta; sem, é só uma previsão. */
    missingLabel: string | null;
}

/** De qual ciclo se trata: o acordo, o vencimento e o que se esperava. */
export function CycleHeader({ preview, missingLabel }: Props) {
    return (
        <div className="flex h-13 items-center gap-2.5 rounded-xl border border-border/60 bg-card/60 px-3">
            <EntityAvatar {...preview.agreement} />
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{preview.agreement.name}</p>
                <p className="truncate text-xs text-muted-foreground">{preview.parcel ? `${preview.parcel}, vence` : "Vence"} {formatCivilDate(preview.dueDate)}</p>
            </div>
            <div className="shrink-0 text-right">
                <p className="font-mono text-sm font-semibold tabular-nums">{formatOptionalMoney(preview.expected === 0 ? null : preview.expected)}</p>
                <p className="text-xs text-muted-foreground">{missingLabel ?? "Previsto"}</p>
            </div>
        </div>
    );
}
