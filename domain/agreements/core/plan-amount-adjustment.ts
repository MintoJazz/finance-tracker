import { civilToLocalNoon, toCivilString } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import type { AgreementContract, AgreementRule } from "../models/agreement.schema";
import type { EffectiveFromValues } from "../models/effective-from.schema";
import { hasEntriesAfter, toAmountDelta } from "./agreement-ledger";
import { resolveEffectiveDate } from "./effective-date";

export interface PlanAmountAdjustmentParams {
    contract: AgreementContract;
    /** Novo valor ABSOLUTO, em centavos. */
    amount: number;
    effective: EffectiveFromValues;
    today: Date;
    cycleEndOf: (rule: AgreementRule, day: string) => string;
}

export interface AmountAdjustmentPlan {
    /** Dia civil em que o novo valor passa a valer. */
    effectiveDay: string;
    /** O que gravar em `effectiveAt`. */
    effectiveAt: Date;
    /** Variação a acrescentar no livro de valores. */
    delta: number;
}

export function planAmountAdjustment(params: PlanAmountAdjustmentParams): AmountAdjustmentPlan {
    const { contract, amount, effective, today, cycleEndOf } = params;
    if (!Number.isInteger(amount) || amount < 0) {
        throw new DomainError("Informe um valor válido, em centavos e não negativo.");
    }

    const effectiveDay = resolveEffectiveDate({
        mode: effective.effectiveMode,
        effectiveFrom: effective.effectiveFrom,
        today,
        rules: contract.rules,
        cycleEndOf,
    });

    // "Agora" grava o instante; datas futuras usam meio-dia local (não viram o dia)
    const effectiveAt = effectiveDay === toCivilString(today) ? today : civilToLocalNoon(effectiveDay);

    // Linhas são deltas: uma linha agendada depois deslocaria o valor já combinado
    if (hasEntriesAfter(contract.amountEntries, effectiveAt)) {
        throw new DomainError("Já existe um ajuste agendado para depois dessa data.");
    }

    const delta = toAmountDelta(amount, contract.amountEntries, effectiveAt);
    if (delta === 0) {
        throw new DomainError("O valor informado é igual ao valor vigente nessa data.");
    }

    return { effectiveDay, effectiveAt, delta };
}
