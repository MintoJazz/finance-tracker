import type { EntryRecord, NewEntry } from "@/domain/movements/models/entry.schema";
import { MovementDomainError } from "./movement-errors";

/**
 * Monta os dois movimentos do lançamento: `outOf` com valor negativo e `into` com valor positivo,
 * de soma zero (`DIR-DB-024`). Pura: as datas seguem civis, a conversão é da fronteira do banco.
 */
export function buildLedgerEntry({ type, outOf, into, amount, description, dueDate, competenceDate }: NewEntry): EntryRecord {
    if (outOf === into) {
        throw new MovementDomainError("As duas contas do lançamento devem ser diferentes.", "SAME_BALANCE");
    }
    if (!Number.isInteger(amount) || amount <= 0) {
        throw new MovementDomainError("O valor do lançamento deve ser maior que zero.", "INVALID_AMOUNT");
    }

    return {
        type,
        description: description.trim(),
        dueDate,
        competenceDate,
        movements: [
            { balanceId: outOf, amount: -amount, direction: "DEBIT" },
            { balanceId: into, amount, direction: "CREDIT" },
        ],
    };
}
