import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const ArchiveRecurrenceSchema = z.object({ id: idSchema("Recorrência inválida") });

export type ArchiveRecurrenceInput = z.infer<typeof ArchiveRecurrenceSchema>;
