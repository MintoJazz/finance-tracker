import type { CycleRuleRecord } from "@/domain/cycles/core/cycle.types";
import { resolveCycleEnd } from "@/domain/cycles/core/cycle-end";
import { utcDateToCivil } from "@/lib/civil-date";
import type { AgreementAdjustmentContext } from "../interfaces/agreement-adjustment-repository.interface";

/** Liga o motor de ciclos ao contrato no formato legado (datas como `Date`). */
export const legacyCycleEndOf =
    (agreement: AgreementAdjustmentContext) =>
    (rule: CycleRuleRecord, day: string): string =>
        resolveCycleEnd(
            {
                ...agreement,
                startsAt: utcDateToCivil(agreement.startsAt),
                endsAt: agreement.endsAt ? utcDateToCivil(agreement.endsAt) : null,
            },
            { ...rule, effectiveFrom: utcDateToCivil(rule.effectiveFrom) },
            day,
        );
