import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const ArchiveWalletSchema = z.object({ id: idSchema("ID da carteira inválido") });

export type ArchiveWalletInput = z.infer<typeof ArchiveWalletSchema>;
