import { z } from "zod";
import { CategoryClassificationBaseSchema, refineClassification } from "@/domain/categories/models/category-classification.schema";
import { NewDirectEntrySchema } from "@/domain/movements/models/direct-entry.schema";
import { AccountKindSchema } from "@/domain/operations/models/operation-draft.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** O que se muda sempre, mesmo depois de pago. */
export const OneTimeIdentitySchema = NewDirectEntrySchema.pick({ description: true });

/** O que só se muda enquanto falta pagar. */
export const OneTimeTermsSchema = NewDirectEntrySchema.pick({ amount: true, dueDate: true }).extend({
    /** O meio de pagamento sugerido; `null` tira a sugestão. */
    account: z.object({ id: idSchema("Meio de pagamento inválido"), kind: AccountKindSchema }).nullable(),
});

export const UpdateOneTimeSchema = OneTimeIdentitySchema.extend({
    ...CategoryClassificationBaseSchema.shape,
    id: idSchema("Acordo inválido"),
    /** `null` deixa o valor, a data e o meio de pagamento como estão. */
    terms: OneTimeTermsSchema.nullable(),
}).superRefine(refineClassification);

export type UpdateOneTimeInput = z.infer<typeof UpdateOneTimeSchema>;
