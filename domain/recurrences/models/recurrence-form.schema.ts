import z from "zod";
import { OptionalPaymentMethodBaseSchema, refineOptionalPaymentMethod } from "@/domain/agreements/models/payment-method.schema";

export const RecurrenceFormDirectionSchema = z.enum(["DEBIT", "CREDIT"], {
    message: "Selecione a natureza da recorrência",
});

export const RecurrenceFormFrequencySchema = z.enum(
    ["WEEKLY", "MONTHLY", "YEARLY"],
    { message: "Selecione a frequência" }
);

export type RecurrenceFormFrequency = z.infer<
    typeof RecurrenceFormFrequencySchema
>;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const StartDateSchema = z
    .string({ message: "Informe a data de início" })
    .regex(ISO_DATE, "Informe uma data de início válida");

/** Campos da recorrência, sem a classificação (de `categories`), que cada feature compõe. */
export const RecurrenceFormBaseSchema = z.object({
    direction: RecurrenceFormDirectionSchema,
    name: z
        .string({ message: "Informe o nome da recorrência" })
        .trim()
        .min(1, "O nome da recorrência é obrigatório")
        .max(100, "O nome deve ter no máximo 100 caracteres"),
    /** A opção ligada na tela (`DEC-042`). Desligada, a recorrência fica sem valor, e cada pagamento o informa. */
    hasAmount: z.boolean(),
    amount: z
        .number({ message: "Informe um valor válido" })
        .int("O valor deve ser em centavos")
        .nonnegative("O valor não pode ser negativo"),
    frequency: RecurrenceFormFrequencySchema,
    /** Início da recorrência (YYYY-MM-DD). */
    startDate: StartDateSchema,
    hasCustomClosingDate: z.boolean(),

    /** Carteira ou cartão sugerido ao pagar, se a opção estiver ligada; receita só aceita carteira (`refinePaymentMethod`). */
    ...OptionalPaymentMethodBaseSchema.shape,

    // Prazos — quais campos valem depende da frequência
    /** Mensal/Anual: dia do mês (1–31). Semanal: dia da semana (0–6). */
    dueDay: z
        .number({ message: "Informe o dia de vencimento" })
        .int()
        .min(0)
        .max(31),
    closingDay: z.number().int().min(0).max(31).nullable().optional(),
    dueMonth: z.number().int().min(1).max(12).nullable().optional(),
    closingMonth: z.number().int().min(1).max(12).nullable().optional(),
});

export type RecurrenceBaseValues = z.infer<typeof RecurrenceFormBaseSchema>;

/** O que a tela diz quando a opção do valor está ligada e ele ficou zerado. */
export const AMOUNT_MISSING = "Informe o valor ou desligue a opção";

/** Com a opção ligada, o valor é exigido: zero é o mesmo que não ter valor. */
export function refineAmount({ hasAmount, amount }: Pick<RecurrenceBaseValues, "hasAmount" | "amount">, ctx: z.RefinementCtx) {
    if (hasAmount && amount <= 0) ctx.addIssue({ code: "custom", path: ["amount"], message: AMOUNT_MISSING });
}

/** Com a opção ligada, o meio é exigido; e uma receita não entra num cartão. */
export function refinePaymentMethod(data: Pick<RecurrenceBaseValues, "direction" | "hasPaymentMethod" | "paymentMethod">, ctx: z.RefinementCtx) {
    refineOptionalPaymentMethod(data, ctx);
    if (data.hasPaymentMethod && data.direction === "CREDIT" && data.paymentMethod?.kind === "CREDIT") {
        ctx.addIssue({ code: "custom", path: ["paymentMethod"], message: "Uma receita não pode ser recebida num cartão" });
    }
}

/** Campos que compõem o passo/seção de prazos. */
export const RecurrenceDeadlinesBaseSchema = RecurrenceFormBaseSchema.pick({
    frequency: true,
    hasCustomClosingDate: true,
    dueDay: true,
    closingDay: true,
    dueMonth: true,
    closingMonth: true,
});

type DeadlinesData = z.infer<typeof RecurrenceDeadlinesBaseSchema>;

/** Regras de prazos por frequência (compartilhadas entre form completo e passo do wizard). */
export function refineDeadlines(data: DeadlinesData, ctx: z.RefinementCtx) {
    const issue = (path: keyof DeadlinesData, message: string) =>
        ctx.addIssue({ code: "custom", path: [path], message });

    const inRange = (v: number | null | undefined, min: number, max: number) =>
        typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

    switch (data.frequency) {
        case "MONTHLY":
            if (!inRange(data.dueDay, 1, 31))
                issue("dueDay", "O dia de vencimento deve ser entre 1 e 31");
            if (data.hasCustomClosingDate && !inRange(data.closingDay, 1, 31))
                issue("closingDay", "O dia de fechamento deve ser entre 1 e 31");
            break;
        case "WEEKLY":
            if (!inRange(data.dueDay, 0, 6))
                issue("dueDay", "Selecione o dia da semana do vencimento");
            if (data.hasCustomClosingDate && !inRange(data.closingDay, 0, 6))
                issue("closingDay", "Selecione o dia da semana do fechamento");
            break;
        case "YEARLY":
            if (!inRange(data.dueDay, 1, 31) || !inRange(data.dueMonth, 1, 12))
                issue("dueMonth", "Informe o dia e o mês de vencimento");
            if (
                data.hasCustomClosingDate &&
                (!inRange(data.closingDay, 1, 31) ||
                    !inRange(data.closingMonth, 1, 12))
            )
                issue("closingMonth", "Informe o dia e o mês de fechamento");
            break;
    }
}

export const RecurrenceDeadlinesSchema =
    RecurrenceDeadlinesBaseSchema.superRefine(refineDeadlines);

/** O que o repositório precisa para criar: a subcategoria já resolvida, ou `null` enquanto ela não foi escolhida. */
export type NewRecurrence = Omit<RecurrenceBaseValues, "hasAmount" | "amount" | "hasPaymentMethod" | "paymentMethod"> & {
    contextId: number;
    /** `null` enquanto a recorrência não tem valor definido. */
    amount: number | null;
    subcategoryId: number | null;
};
