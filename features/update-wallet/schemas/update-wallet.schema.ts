import type z from "zod";
import { WalletFormSchema } from "@/domain/wallets/models/wallet.schema";
import { idSchema } from "@/lib/schemas/id.schema";

export const UpdateWalletFormSchema = WalletFormSchema.pick({ name: true });

export type UpdateWalletFormValues = z.infer<typeof UpdateWalletFormSchema>;

export const UpdateWalletSchema = UpdateWalletFormSchema.extend({
    id: idSchema("ID da carteira inválido"),
});

export type UpdateWalletInput = z.infer<typeof UpdateWalletSchema>;
