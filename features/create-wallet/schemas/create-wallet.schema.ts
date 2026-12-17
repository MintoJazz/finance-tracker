import type z from "zod";
import { WalletFormSchema } from "@/domain/wallets/models/wallet.schema";

export const CreateWalletSchema = WalletFormSchema.pick({ name: true });

export type CreateWalletInput = z.infer<typeof CreateWalletSchema>;
