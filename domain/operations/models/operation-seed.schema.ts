import { z } from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { idSchema } from "@/lib/schemas/id.schema";
import { AccountKindSchema, OperationNatureSchema } from "./operation-draft.schema";

/** O que uma tela pode pré-preencher ao abrir a operação (`DIR-UX`: a origem só pré-preenche). */
export const OperationSeedSchema = z.object({
    nature: OperationNatureSchema.optional(),
    accountId: idSchema().optional(),
    accountKind: AccountKindSchema.optional(),
    categoryId: idSchema().optional(),
    subcategoryId: idSchema().optional(),
    amount: z.number().int().positive().optional(),
    description: z.string().trim().max(120).optional(),
    dueDate: CivilDateSchema.optional(),
});

export type OperationSeed = z.infer<typeof OperationSeedSchema>;
