import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const RestoreInstallmentSchema = z.object({ id: idSchema("Parcelamento inválido.") });

export type RestoreInstallmentInput = z.infer<typeof RestoreInstallmentSchema>;
