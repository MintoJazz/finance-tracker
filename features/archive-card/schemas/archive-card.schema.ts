import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const ArchiveCardSchema = z.object({ id: idSchema("ID do cartão inválido") });

export type ArchiveCardInput = z.infer<typeof ArchiveCardSchema>;
