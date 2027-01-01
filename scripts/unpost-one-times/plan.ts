import type { LiveEntry } from "@/domain/movements/models/entry.schema";

/** O que o script faz com um pontual que nasceu lançado. Só `REVERSE` muda algo; o resto sai na listagem. */
export type UnpostDecision =
    /** Nada lançado: já é como os novos. */
    | { kind: "ALREADY_OPEN" }
    /** Tem pagamento, transferência ou cobrança: o que foi lançado fica. */
    | { kind: "HAS_PAYMENT" }
    /** A conta lançada não bate com o contrato: sem ela, a dívida mudaria de valor ou de data. */
    | { kind: "DIVERGES"; posted: PostedBill; contract: PostedBill }
    /** Desativado: sem lançamento, ele sumiria das telas. */
    | { kind: "DISABLED" }
    | { kind: "REVERSE"; entryId: number; posted: PostedBill };

export type PostedBill = { amount: number; dueDate: string };

/** Decide se a conta do pontual em aberto pode ser estornada sem mudar o que ele deve (`DEC-039`). */
export function planUnpost(id: number, isEnabled: boolean, entries: readonly LiveEntry[], contract: PostedBill): UnpostDecision {
    if (entries.length === 0) return { kind: "ALREADY_OPEN" };
    const [accrual, ...others] = entries;
    if (others.length > 0 || accrual.type !== "ACCRUAL") return { kind: "HAS_PAYMENT" };
    if (!isEnabled) return { kind: "DISABLED" };

    const movement = accrual.movements.find(({ balanceId }) => balanceId === id);
    const posted = { amount: Math.abs(movement?.amount ?? 0), dueDate: accrual.competenceDate };
    if (posted.amount !== contract.amount || posted.dueDate !== contract.dueDate) return { kind: "DIVERGES", posted, contract };
    return { kind: "REVERSE", entryId: accrual.id, posted };
}
