import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const RestoreRecurrenceSchema = z.object({ id: idSchema("Recorrência inválida") });

export type RestoreRecurrenceInput = z.infer<typeof RestoreRecurrenceSchema>;
