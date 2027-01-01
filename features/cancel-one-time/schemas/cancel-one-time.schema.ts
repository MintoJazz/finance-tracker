import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const CancelOneTimeSchema = z.object({ id: idSchema("Lançamento inválido") });

export type CancelOneTimeInput = z.infer<typeof CancelOneTimeSchema>;
