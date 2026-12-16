import z from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

export const RestoreWalletSchema = z.object({ id: idSchema("ID da carteira inválido") });

export type RestoreWalletInput = z.infer<typeof RestoreWalletSchema>;
