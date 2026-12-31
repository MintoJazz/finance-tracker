import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const CancelOneTimeSchema = z.object({ id: idSchema("Acordo inválido") });

export type CancelOneTimeInput = z.infer<typeof CancelOneTimeSchema>;
