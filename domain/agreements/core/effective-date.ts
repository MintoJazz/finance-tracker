import { addCivilDays, toCivilString } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import type { EffectiveMode } from "../models/effective-from.schema";
import { resolveEffectiveRule, type EffectiveRule } from "./agreement-ledger";

export interface ResolveEffectiveDateParams<R extends EffectiveRule> {
    mode: EffectiveMode;
    /** YYYY-MM-DD; obrigatório quando `mode` é DATE. */
    effectiveFrom?: string | null;
    today: Date;
    rules: R[];
    /** Último dia do ciclo que contém `day`, pela regra dada. É do motor de ciclos, que o chamador liga. */
    cycleEndOf: (rule: R, day: string) => string;
}

/**
 * Resolve "quando começa a valer" em um dia civil concreto (YYYY-MM-DD):
 * - NOW: hoje
 * - DATE: a data informada (nunca no passado)
 * - NEXT_CYCLE: o dia seguinte ao fim do ciclo vigente
 */
export function resolveEffectiveDate<R extends EffectiveRule>(params: ResolveEffectiveDateParams<R>): string {
    const todayCivil = toCivilString(params.today);

    switch (params.mode) {
        case "NOW":
            return todayCivil;

        case "DATE": {
            if (!params.effectiveFrom) {
                throw new DomainError("Informe a data em que o ajuste começa a valer.");
            }
            if (params.effectiveFrom < todayCivil) {
                throw new DomainError("A data de vigência não pode estar no passado.");
            }
            return params.effectiveFrom;
        }

        case "NEXT_CYCLE": {
            const activeRule = resolveEffectiveRule(params.rules, params.today);
            if (!activeRule) {
                throw new DomainError("Não há regra de ciclo para calcular o próximo ciclo.");
            }
            return addCivilDays(params.cycleEndOf(activeRule, todayCivil), 1);
        }
    }
}
