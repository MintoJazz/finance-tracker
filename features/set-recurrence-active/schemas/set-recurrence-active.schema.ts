import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const SetRecurrenceActiveSchema = z.object({ id: idSchema("Recorrência inválida"), isActive: z.boolean() });

export type SetRecurrenceActiveInput = z.infer<typeof SetRecurrenceActiveSchema>;
