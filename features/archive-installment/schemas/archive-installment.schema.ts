import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const ArchiveInstallmentSchema = z.object({ id: idSchema("Parcelamento inválido.") });

export type ArchiveInstallmentInput = z.infer<typeof ArchiveInstallmentSchema>;
