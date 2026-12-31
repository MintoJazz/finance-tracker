import { PaymentMethodKindSchema, type PaymentMethod } from "../models/payment-method.schema";

interface Destination {
    id: number;
    contextId: number;
    name: string;
    balanceType: string;
    appearance: { icon: string | null; color: string | null } | null;
}

/**
 * O meio de pagamento declarado na regra de baixa (DIR-DB-050). Só carteira e cartão do próprio espaço são
 * meio de pagamento: o vínculo com outra conta ou com outro espaço é cobrança, e dela não sai nome.
 */
export function toPaymentMethod(contextId: number, destination: Destination | null | undefined): PaymentMethod | null {
    const kind = PaymentMethodKindSchema.safeParse(destination?.balanceType);
    if (!destination || !kind.success || destination.contextId !== contextId) return null;

    return {
        id: destination.id,
        name: destination.name,
        icon: destination.appearance?.icon ?? null,
        color: destination.appearance?.color ?? null,
        kind: kind.data,
    };
}
