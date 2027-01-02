import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const CloseInstallmentSchema = z.object({ id: idSchema("Parcelamento inválido.") });

export type CloseInstallmentInput = z.infer<typeof CloseInstallmentSchema>;
