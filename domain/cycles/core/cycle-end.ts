import type { AgreementContract, AgreementRule } from "@/domain/agreements/models/agreement.schema";
import { civilToLocalMidnight, toCivilString } from "@/lib/civil-date";
import { CycleEngineRegistry } from "./cycle-engine.registry";

export type CycleContract = Pick<AgreementContract, "balanceId" | "frequency" | "interval" | "startsAt" | "endsAt">;

/** Último dia (YYYY-MM-DD) do ciclo do contrato que contém `day`, pela regra dada. */
export function resolveCycleEnd(contract: CycleContract, rule: AgreementRule, day: string): string {
    const geometry = CycleEngineRegistry.getStrategy(contract.frequency).resolveGeometryForDate(
        civilToLocalMidnight(day),
        {
            frequency: contract.frequency,
            interval: contract.interval,
            startsAt: civilToLocalMidnight(contract.startsAt),
            endsAt: contract.endsAt ? civilToLocalMidnight(contract.endsAt) : null,
        },
        { ...rule, agreementId: contract.balanceId, effectiveFrom: civilToLocalMidnight(rule.effectiveFrom) },
    );
    return toCivilString(geometry.endsAt);
}
