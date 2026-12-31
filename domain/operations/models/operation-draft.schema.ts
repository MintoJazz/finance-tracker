import { z } from "zod";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { NewDirectEntrySchema } from "@/domain/movements/models/direct-entry.schema";
import type { OperationKind } from "../core/bases";
import type { IntentSlices } from "../core/intents";

/** Sentido da operação: pagar tira da conta, receber coloca nela. */
export const OperationNatureSchema = NewDirectEntrySchema.shape.nature;
export type OperationNature = z.infer<typeof OperationNatureSchema>;

/** Que tipo de conta recebe o lançamento: carteira ou cartão de crédito. */
export const AccountKindSchema = z.enum(["WALLET", "CREDIT"]);
export type AccountKind = z.infer<typeof AccountKindSchema>;

/** A fatia que todo lançamento tem: conta, valor, datas e descrição (a classificação é irmã dela). */
export const BaseSliceSchema = z.object({
    accountId: z.number({ error: "Selecione onde a operação será registrada" }).int().positive("Selecione onde a operação será registrada"),
    accountKind: AccountKindSchema,
    amount: NewDirectEntrySchema.shape.amount,
    dueDate: z.iso.date({ error: "Informe a data da operação" }),
    description: NewDirectEntrySchema.shape.description,
});
export type BaseSlice = z.infer<typeof BaseSliceSchema>;

/** A conta quando dá para seguir sem escolher: a ausente e a desmarcada (`null`) são a mesma coisa. */
export const OptionalAccountSchema = z.object({
    accountId: BaseSliceSchema.shape.accountId.nullish().transform((id) => id ?? undefined),
    accountKind: BaseSliceSchema.shape.accountKind.nullish().transform((kind) => kind ?? undefined),
});

/**
 * O rascunho de uma operação. A classificação (categoria e subcategoria, existentes ou novas) fica
 * na raiz, com os quatro campos do bloco de `categories`, que os lê e escreve sem prefixo.
 * `intents` guarda uma fatia por intenção ativa: a fatia presente é a intenção ativa.
 */
export type OperationDraft = {
    kind?: OperationKind;
    nature: OperationNature;
    base: BaseSlice;
    intents: IntentSlices;
} & CategoryClassificationValues;

/** A fatia base em preenchimento; a conta desmarcada vale `null`. */
export type PartialBaseSlice = Partial<Omit<BaseSlice, "accountId" | "accountKind">> & { accountId?: number | null; accountKind?: AccountKind | null };

/** O rascunho enquanto o usuário preenche: tudo opcional, e uma intenção desligada vale `null`. */
export type PartialOperationDraft = {
    kind?: OperationKind;
    nature?: OperationNature;
    base?: PartialBaseSlice;
    intents?: { [K in keyof IntentSlices]?: IntentSlices[K] | null };
} & CategoryClassificationValues;

