import type { RecurrenceCycleCommandContext } from "@/features/recurrence-profile/commands/types";
import type { UseRecurrenceCycleFiltersReturn } from "@/features/recurrence-profile/hooks/use-cycle-filters";
import type { RecurrenceCycles } from "@/features/recurrence-profile/use-cases/get-recurrence-cycles.use-case";

export interface CyclesSlice extends UseRecurrenceCycleFiltersReturn {
    /** `null`: a carga dos ciclos falhou na page. */
    data: RecurrenceCycles | null;
    /** Endereço da página, sobre a qual os drawers abrem. */
    basePath: string;
    commandContext: RecurrenceCycleCommandContext;
}
