import { differenceInCalendarDays } from "date-fns";
import { z } from "zod";
import { CycleAgreementTypeSchema, CycleDirectionSchema } from "@/domain/cycles/models/cycle-list-item.schema";
import { civilToLocalMidnight } from "@/lib/civil-date";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { PlannerGroupSchema } from "./planner-group.schema";

/** Maior período próprio, contando o primeiro e o último dia. */
export const MAX_PLANNER_PERIOD_DAYS = 366;

const MAX_OFFSET_MONTHS = 1200;

const PeriodFieldsSchema = z.object({
    /** Meses a partir do atual; ignorado quando há `from` e `to`. */
    offset: z.coerce.number().int().min(-MAX_OFFSET_MONTHS).max(MAX_OFFSET_MONTHS).catch(0),
    from: CivilDateSchema.optional().catch(undefined),
    to: CivilDateSchema.optional().catch(undefined),
});

/** Período próprio incompleto, invertido ou longo demais abre o mês atual. */
function normalizePeriod<T extends z.infer<typeof PeriodFieldsSchema>>(params: T): T {
    const { from, to } = params;
    if (!from && !to) return params;
    if (from && to && from <= to) {
        const days = differenceInCalendarDays(civilToLocalMidnight(to), civilToLocalMidnight(from)) + 1;
        if (days <= MAX_PLANNER_PERIOD_DAYS) return { ...params, offset: 0 };
    }
    return { ...params, offset: 0, from: undefined, to: undefined };
}

/** `searchParams` do planner que definem o período: é tudo o que os totais recebem. */
export const PlannerPeriodSchema = PeriodFieldsSchema.transform(normalizePeriod);

/** `searchParams` do planner: valor inválido cai no padrão. */
export const PlannerFiltersSchema = PeriodFieldsSchema.extend({
    /** Nome do acordo ou categoria. */
    q: z
        .string()
        .trim()
        .transform((value) => value || undefined)
        .optional()
        .catch(undefined),
    type: CycleAgreementTypeSchema.optional().catch(undefined),
    direction: CycleDirectionSchema.optional().catch(undefined),
    group: PlannerGroupSchema.optional().catch(undefined),
}).transform(normalizePeriod);

export type PlannerPeriod = z.infer<typeof PlannerPeriodSchema>;
export type PlannerFilters = z.infer<typeof PlannerFiltersSchema>;
