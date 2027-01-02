import z from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { EntityOptionSchema } from "@/types/entity.types";
import { AgreementContractSchema } from "./agreement.schema";

export const AgreementAccountTypeSchema = z.enum(["PAYABLE", "RECEIVABLE", "CREDIT", "INSTALLMENT"]);
export type AgreementAccountType = z.infer<typeof AgreementAccountTypeSchema>;

/** Conta com contrato, no que os ciclos dela precisam, e a que categoria ela pertence. */
export const AgreementAccountSchema = EntityOptionSchema.extend({
    type: AgreementAccountTypeSchema,
    /** Interruptor gravado no contrato. */
    isEnabled: z.boolean(),
    isArchived: z.boolean(),
    /** Dia do cadastro: antes dele não há ciclo a confirmar. */
    createdAt: CivilDateSchema,
    contract: AgreementContractSchema.omit({ balanceId: true, amountEntries: true }),
    /** Nula no cartão e na conta sem classificação. No repasse, é a da conta que o originou. */
    category: EntityOptionSchema.nullable(),
});
export type AgreementAccount = z.infer<typeof AgreementAccountSchema>;

export const SettlementAccountTypeSchema = z.enum([
    "WALLET",
    "CREDIT",
    "RESERVE",
    "CATEGORY",
    "PAYABLE",
    "RECEIVABLE",
    "INSTALLMENT",
]);

/** Vínculo de baixa visto de uma conta do espaço. Da outra ponta, só tipo e espaço: nunca nome nem saldo. */
export const SettlementLinkSchema = z.object({
    balanceId: z.number().int(),
    /** `OUT`: a conta baixa na outra. `IN`: a outra baixa nesta. */
    direction: z.enum(["OUT", "IN"]),
    mode: z.enum(["AUTO", "MANUAL"]),
    other: z.object({
        balanceId: z.number().int(),
        contextId: z.number().int(),
        type: SettlementAccountTypeSchema,
    }),
});
export type SettlementLink = z.infer<typeof SettlementLinkSchema>;
