import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const SwitchSpaceSchema = z.object({ targetContextId: idSchema("Espaço inválido") });

export type SwitchSpaceInput = z.infer<typeof SwitchSpaceSchema>;
