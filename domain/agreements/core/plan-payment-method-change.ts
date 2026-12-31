import { DomainError } from "@/lib/domain-error";
import type { SettlementRuleVersion } from "../models/agreement.schema";
import type { PaymentMethodRef } from "../models/payment-method.schema";

export type PaymentMethodChange = { type: "KEEP" } | { type: "REMOVE" } | { type: "SET"; method: PaymentMethodRef };

/**
 * O que muda na sugestão de um acordo que já existe. `undefined` mantém o que está; `null` tira. O mesmo
 * meio não regrava (pode estar arquivado), e um acordo que se paga por uma cobrança não muda por aqui.
 */
export function planPaymentMethodChange(
    current: Pick<SettlementRuleVersion, "destinationBalanceId" | "destinationType"> | null,
    method: PaymentMethodRef | null | undefined,
): PaymentMethodChange {
    if (method === undefined) return { type: "KEEP" };
    if (current && current.destinationType !== "WALLET" && current.destinationType !== "CREDIT") {
        if (method) throw new DomainError("O meio de pagamento deste acordo é definido pela cobrança a que ele pertence.");
        return { type: "KEEP" };
    }
    if (current?.destinationBalanceId === method?.id) return { type: "KEEP" };
    return method ? { type: "SET", method } : { type: "REMOVE" };
}
