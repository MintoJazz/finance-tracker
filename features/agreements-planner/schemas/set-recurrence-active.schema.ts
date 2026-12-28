import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const SetPlannerRecurrenceActiveSchema = z.object({ id: idSchema("Recorrência inválida"), isActive: z.boolean() });

export type SetPlannerRecurrenceActiveInput = z.infer<typeof SetPlannerRecurrenceActiveSchema>;
