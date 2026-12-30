import { z } from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { idSchema } from "@/lib/schemas/id.schema";
import { CycleAgreementTypeSchema } from "./cycle-list-item.schema";

/** O que identifica um ciclo entre acordos: o acordo (na fatura, o cartão) e o início. */
export const CycleRefSchema = z.object({
    type: CycleAgreementTypeSchema,
    id: idSchema("Acordo inválido"),
    from: CivilDateSchema,
});
export type CycleRef = z.infer<typeof CycleRefSchema>;
