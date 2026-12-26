import type { DirectEntryRecord, NewDirectEntry } from "@/domain/movements/models/direct-entry.schema";
import { MovementDomainError } from "./movement-errors";

/**
 * Lançamento direto: a conta e a contrapartida recebem valores de sinais opostos e soma zero
 * (`DIR-DB-024`). Pagar tira da conta (`-valor`); receber coloca nela (`+valor`). A competência
 * padrão é o vencimento. Pura: as datas seguem civis, a conversão é da fronteira do banco.
 */
export function buildDirectEntry(entry: NewDirectEntry): DirectEntryRecord {
    if (entry.accountId === entry.counterpartId) {
        throw new MovementDomainError("A conta e a contrapartida do lançamento devem ser diferentes.", "SAME_BALANCE");
    }

    const amount = Math.abs(Math.round(entry.amount));
    const accountAmount = entry.nature === "PAY" ? -amount : amount;
    const counterpartAmount = -accountAmount;
    const direction = (value: number) => (value < 0 ? "DEBIT" : "CREDIT");

    return {
        description: entry.description.trim(),
        type: "DIRECT",
        dueDate: entry.dueDate,
        competenceDate: entry.competenceDate ?? entry.dueDate,
        movements: [
            { balanceId: entry.accountId, amount: accountAmount, direction: direction(accountAmount) },
            { balanceId: entry.counterpartId, amount: counterpartAmount, direction: direction(counterpartAmount) },
        ],
    };
}
