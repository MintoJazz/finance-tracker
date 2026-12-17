import z from "zod";
import { WalletSummarySchema } from "./wallet.schema";

/** O que só a página da carteira mostra, além do resumo (DIR-ARQ-015). */
export const WalletDetailsSchema = WalletSummarySchema.extend({
    createdAt: z.date(),
});

export type WalletDetails = z.infer<typeof WalletDetailsSchema>;
