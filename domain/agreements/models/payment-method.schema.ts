import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";
import { EntityOptionSchema } from "@/types/entity.types";

/** Por onde um acordo é pago ou recebido: carteira ou cartão de crédito. */
export const PaymentMethodKindSchema = z.enum(["WALLET", "CREDIT"]);
export type PaymentMethodKind = z.infer<typeof PaymentMethodKindSchema>;

/** O meio de pagamento escolhido num formulário; o servidor confere se a conta é mesmo desse tipo. */
export const PaymentMethodRefSchema = z.object({
    id: idSchema("Meio de pagamento inválido"),
    kind: PaymentMethodKindSchema,
});
export type PaymentMethodRef = z.infer<typeof PaymentMethodRefSchema>;

/** Referência ao meio de pagamento de um acordo (DIR-ARQ-016). */
export const PaymentMethodSchema = EntityOptionSchema.extend({ kind: PaymentMethodKindSchema });
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;
