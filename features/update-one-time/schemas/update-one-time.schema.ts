import { z } from "zod";
import { refineAmount } from "@/domain/agreements/models/optional-amount.schema";
import { OptionalPaymentMethodBaseSchema, PAYMENT_METHOD_MISSING } from "@/domain/agreements/models/payment-method.schema";
import { dropUnusedClassification, OptionalClassificationBaseSchema, looseCategoryDrafts, refineOptionalClassification, refineOptionalNamedClassification } from "@/domain/categories/models/category-classification.schema";
import { oneTimeAmountRefusal } from "@/domain/cycles/core/plan-one-time-edit";
import { NewDirectEntrySchema } from "@/domain/movements/models/direct-entry.schema";
import { AccountKindSchema } from "@/domain/operations/models/operation-draft.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** O que se muda sempre, mesmo depois de pago. */
const OneTimeIdentitySchema = NewDirectEntrySchema.pick({ description: true });

/** O que só se muda enquanto falta pagar. */
const OneTimeTermsSchema = NewDirectEntrySchema.pick({ dueDate: true }).extend({
    /** `null` deixa o lançamento sem valor definido. */
    amount: NewDirectEntrySchema.shape.amount.nullable(),
    /** O meio de pagamento sugerido; `null` tira a sugestão. */
    account: z.object({ id: idSchema("Meio de pagamento inválido"), kind: AccountKindSchema }).nullable(),
});

export const UpdateOneTimeSchema = dropUnusedClassification(
    OneTimeIdentitySchema.extend({
        ...OptionalClassificationBaseSchema.shape,
        id: idSchema("Lançamento inválido"),
        /** `null` deixa o valor, a data e o meio de pagamento como estão. */
        terms: OneTimeTermsSchema.nullable(),
    }).superRefine(refineOptionalClassification),
);

export type UpdateOneTimeInput = z.infer<typeof UpdateOneTimeSchema>;

/** O formulário: o meio de pagamento vai só pelo id; o tipo sai da lista ao gravar. */
const OneTimeFormSchema = NewDirectEntrySchema.pick({ description: true, dueDate: true }).extend({
    /** A opção ligada na tela (`DEC-043`); desligada, o valor não vale e é informado ao pagar. */
    hasAmount: z.boolean(),
    amount: z.number({ error: "Informe um valor válido" }).int().nonnegative(),
    ...OptionalClassificationBaseSchema.shape,
    hasPaymentMethod: OptionalPaymentMethodBaseSchema.shape.hasPaymentMethod,
    accountId: idSchema("Meio de pagamento inválido").nullable(),
});
export type EditOneTimeFormValues = z.infer<typeof OneTimeFormSchema>;

export const DescriptionStepSchema = OneTimeFormSchema.pick({ description: true });
export const DateStepSchema = OneTimeFormSchema.pick({ dueDate: true });
/** Só existe com a opção ligada: escolher é obrigatório. */
export const AccountStepSchema = z.object({ accountId: OneTimeFormSchema.shape.accountId.refine((id) => id !== null, PAYMENT_METHOD_MISSING) });

/** Com a opção ligada, o valor é exigido e não fica abaixo do que já foi pago. */
export const amountStepSchema = (paid: number) =>
    OneTimeFormSchema.pick({ hasAmount: true, amount: true }).superRefine(({ hasAmount, amount }, ctx) => {
        refineAmount({ hasAmount, amount }, ctx);
        const message = hasAmount && amount > 0 ? oneTimeAmountRefusal(amount, paid) : null;
        if (message) ctx.addIssue({ code: "custom", path: ["amount"], message });
    });

/** Descrição e classificação numa tela; os nomes do que se cria são digitados nos campos. */
export const IdentityStepSchema = OneTimeFormSchema.omit({ hasAmount: true, amount: true, dueDate: true, hasPaymentMethod: true, accountId: true }).extend(looseCategoryDrafts).superRefine(refineOptionalNamedClassification);

const AccountFieldSchema = OneTimeFormSchema.pick({ hasPaymentMethod: true, accountId: true }).superRefine(({ hasPaymentMethod, accountId }, ctx) => {
    if (hasPaymentMethod && accountId === null) ctx.addIssue({ code: "custom", path: ["accountId"], message: PAYMENT_METHOD_MISSING });
});

/** Tudo numa tela só, enquanto falta pagar. */
export const fullStepSchema = (paid: number) => IdentityStepSchema.and(DateStepSchema).and(AccountFieldSchema).and(amountStepSchema(paid));
