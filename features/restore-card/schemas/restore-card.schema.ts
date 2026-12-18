import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const RestoreCardSchema = z.object({ id: idSchema("ID do cartão inválido") });

export type RestoreCardInput = z.infer<typeof RestoreCardSchema>;
