import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { CycleWaiver, LiveEntry, NewEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import type { CycleToPay } from "./plan-cycle-payment";

/**
 * As saídas do ciclo vencido em que nada foi registrado, além do pagamento (`DIR-DOM-042`): "ainda vou pagar", que
 * lança só a conta, e "não houve cobrança", que dispensa o ciclo.
 */

/** O que tira o ciclo dessa situação; `null` quando ele ainda está a confirmar. */
export function unrecordedCycleBlocker({ ref, hasEntries, dueDate }: Pick<CycleToPay, "ref" | "hasEntries" | "dueDate">, today: string): string | null {
    if (ref.type !== "RECURRENCE") return "Só o ciclo de uma recorrência pode ser confirmado assim.";
    if (hasEntries) return "Este ciclo já tem registro. Atualize a página e confira a situação dele.";
    if (dueDate >= today) return "Este ciclo ainda não venceu.";
    return null;
}

/** A conta que existe e não foi paga: só a despesa ou a receita, no ciclo e no vencimento dele. Com ela, o ciclo fica Atrasado. */
export function planCycleBill(cycle: CycleToPay, amount: number, today: string): NewEntry {
    const blocker = unrecordedCycleBlocker(cycle, today);
    if (blocker) throw new DomainError(blocker);
    const { ref, to, dueDate, direction, categoryId, description } = cycle;
    if (categoryId === null) throw new DomainError("Escolha a categoria deste acordo para registrar a conta.");

    const [outOf, into] = direction === "DEBIT" ? [ref.id, categoryId] : [categoryId, ref.id];
    // O vencimento pode cair depois do fechamento; a competência fica sempre dentro do ciclo (`DIR-DB-041`).
    const competenceDate = dueDate < ref.from ? ref.from : dueDate > to ? to : dueDate;
    return { type: "ACCRUAL", outOf, into, amount, description, dueDate, competenceDate };
}

/** A dispensa de um ciclo, no início dele e com o dia em que a pessoa a registrou (`DIR-DB-028`). */
export function planCycleWaiver(cycle: CycleToPay, today: string): CycleWaiver {
    const blocker = unrecordedCycleBlocker(cycle, today);
    if (blocker) throw new DomainError(blocker);
    const { ref, direction, description } = cycle;
    return {
        balanceId: ref.id,
        description: `${direction === "DEBIT" ? "Não houve cobrança" : "Não houve recebimento"}: ${description}`,
        dueDate: today,
        competenceDate: ref.from,
    };
}

const isWaiver = ({ type, movements }: LiveEntry): boolean => type === "ADJUSTMENT" && movements.every(({ amount }) => amount === 0);

/** As dispensas do ciclo a estornar. Com outro lançamento nele, a situação já não é a dispensa. */
export function planWaiverUndo(ref: CycleRef, entries: LiveEntry[]): LiveEntry[] {
    if (ref.type !== "RECURRENCE" || entries.length === 0 || !entries.every(isWaiver)) {
        throw new DomainError("Este ciclo não está dispensado. Atualize a página e confira a situação dele.");
    }
    return entries;
}
