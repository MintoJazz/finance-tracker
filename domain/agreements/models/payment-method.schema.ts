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

/** O que a tela diz quando a opção está ligada e nada foi escolhido. */
export const PAYMENT_METHOD_MISSING = "Escolha o meio de pagamento ou desligue a opção";

/**
 * O meio de pagamento de quem pode deixá-lo para a hora de pagar (`DEC-039`): `hasPaymentMethod` é a opção
 * ligada na tela. Desligada, nada é pedido, e o que tiver sido escolhido antes não vale.
 */
export const OptionalPaymentMethodBaseSchema = z.object({
    hasPaymentMethod: z.boolean(),
    paymentMethod: PaymentMethodRefSchema.nullable(),
});
export type OptionalPaymentMethodValues = z.infer<typeof OptionalPaymentMethodBaseSchema>;

export function refineOptionalPaymentMethod({ hasPaymentMethod, paymentMethod }: OptionalPaymentMethodValues, ctx: z.RefinementCtx) {
    if (hasPaymentMethod && !paymentMethod) ctx.addIssue({ code: "custom", path: ["paymentMethod"], message: PAYMENT_METHOD_MISSING });
}

/** A tela que só existe com a opção ligada: escolher é obrigatório. */
export const PaymentMethodStepSchema = z.object({
    paymentMethod: PaymentMethodRefSchema.nullish().refine((method) => method != null, PAYMENT_METHOD_MISSING),
});

/** O schema de gravação de quem pode ficar sem meio de pagamento: com a opção desligada, o escolhido é descartado. */
export const dropUnusedPaymentMethod = <T extends z.ZodType>(schema: T) =>
    z.preprocess((input) => {
        if (typeof input !== "object" || input === null || (input as { hasPaymentMethod?: unknown }).hasPaymentMethod !== false) return input;
        return { ...input, paymentMethod: null };
    }, schema);
