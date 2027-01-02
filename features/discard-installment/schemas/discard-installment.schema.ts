import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const DiscardInstallmentSchema = z.object({ id: idSchema("Parcelamento inválido.") });

export type DiscardInstallmentInput = z.infer<typeof DiscardInstallmentSchema>;
