import { DomainError } from "@/lib/domain-error";
import type { AgreementContract, AgreementFrequency, AgreementRule } from "../models/agreement.schema";
import type { EffectiveFromValues } from "../models/effective-from.schema";
import { resolveEffectiveDate } from "./effective-date";

export interface DeadlinesInput {
    dueDay: number;
    dueMonth?: number | null;
    closingDay?: number | null;
    closingMonth?: number | null;
}

export interface Deadlines {
    dueDay: number;
    dueMonth: number | null;
    closingDay: number | null;
    closingMonth: number | null;
}

const inRange = (value: number | null | undefined, min: number, max: number) =>
    typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

/**
 * Valida e normaliza os prazos conforme a frequência do contrato (nunca a do payload):
 * - MONTHLY: dias 1–31; sem meses
 * - WEEKLY: dias da semana 0–6; sem meses
 * - YEARLY: dia 1–31 + mês 1–12
 * Sem `hasClosing`, o fechamento é descartado.
 */
export function normalizeDeadlines(
    frequency: AgreementFrequency,
    input: DeadlinesInput,
    hasClosing: boolean,
): Deadlines {
    const fail = (message: string): never => {
        throw new DomainError(message);
    };

    switch (frequency) {
        case "MONTHLY": {
            if (!inRange(input.dueDay, 1, 31)) fail("O dia de vencimento deve ser entre 1 e 31.");
            if (hasClosing && !inRange(input.closingDay, 1, 31)) fail("O dia de fechamento deve ser entre 1 e 31.");
            return {
                dueDay: input.dueDay,
                dueMonth: null,
                closingDay: hasClosing ? (input.closingDay as number) : null,
                closingMonth: null,
            };
        }
        case "WEEKLY": {
            if (!inRange(input.dueDay, 0, 6)) fail("Selecione o dia da semana do vencimento.");
            if (hasClosing && !inRange(input.closingDay, 0, 6)) fail("Selecione o dia da semana do fechamento.");
            return {
                dueDay: input.dueDay,
                dueMonth: null,
                closingDay: hasClosing ? (input.closingDay as number) : null,
                closingMonth: null,
            };
        }
        case "YEARLY": {
            if (!inRange(input.dueDay, 1, 31) || !inRange(input.dueMonth, 1, 12)) {
                fail("Informe o dia e o mês de vencimento.");
            }
            if (hasClosing && (!inRange(input.closingDay, 1, 31) || !inRange(input.closingMonth, 1, 12))) {
                fail("Informe o dia e o mês de fechamento.");
            }
            return {
                dueDay: input.dueDay,
                dueMonth: input.dueMonth as number,
                closingDay: hasClosing ? (input.closingDay as number) : null,
                closingMonth: hasClosing ? (input.closingMonth as number) : null,
            };
        }
        default:
            return fail("A frequência deste acordo não permite ajuste de prazos.");
    }
}

export interface PlanDeadlinesAdjustmentParams {
    contract: AgreementContract;
    deadlines: DeadlinesInput;
    hasClosing: boolean;
    effective: EffectiveFromValues;
    today: Date;
    cycleEndOf: (rule: AgreementRule, day: string) => string;
}

export function planDeadlinesAdjustment(
    params: PlanDeadlinesAdjustmentParams,
): { effectiveFrom: string; rule: Deadlines } {
    const { contract, effective } = params;
    const rule = normalizeDeadlines(contract.frequency, params.deadlines, params.hasClosing);
    const effectiveFrom = resolveEffectiveDate({
        mode: effective.effectiveMode,
        effectiveFrom: effective.effectiveFrom,
        today: params.today,
        rules: contract.rules,
        cycleEndOf: params.cycleEndOf,
    });
    return { effectiveFrom, rule };
}
