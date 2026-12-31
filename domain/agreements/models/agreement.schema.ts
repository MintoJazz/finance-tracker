import z from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import type { SettlementLink } from "./agreement-account.schema";

export const AgreementFrequencySchema = z.enum(["ONCE", "WEEKLY", "MONTHLY", "YEARLY"]);
export type AgreementFrequency = z.infer<typeof AgreementFrequencySchema>;

/** Uma versão dos prazos do contrato (`CycleRule`). */
export const AgreementRuleSchema = z.object({
    id: z.number().int(),
    dueDay: z.number().int(),
    dueMonth: z.number().int().nullable(),
    closingDay: z.number().int().nullable(),
    closingMonth: z.number().int().nullable(),
    effectiveFrom: CivilDateSchema,
});
export type AgreementRule = z.infer<typeof AgreementRuleSchema>;

/** Uma linha do livro de valores: o vigente numa data é a soma das que já começaram. */
export const AgreementAmountSchema = z.object({
    amount: z.number().int(),
    effectiveAt: CivilDateSchema,
});
export type AgreementAmount = z.infer<typeof AgreementAmountSchema>;

export const AgreementContractSchema = z.object({
    /** Id do contrato, que é o da conta (`Balance`). */
    balanceId: z.number().int(),
    frequency: AgreementFrequencySchema,
    interval: z.number().int(),
    startsAt: CivilDateSchema,
    endsAt: CivilDateSchema.nullable(),
    rules: z.array(AgreementRuleSchema),
    amountEntries: z.array(AgreementAmountSchema),
});
export type AgreementContract = z.infer<typeof AgreementContractSchema>;

/** Versão da regra de baixa de uma obrigação (DIR-DB-050): por onde ela será paga. */
export interface NewSettlementRuleVersion {
    agreementId: number;
    destinationBalanceId: number;
    /** AUTO é vínculo declarado, nunca pagamento (DIR-DB-051). */
    mode: "AUTO" | "MANUAL";
    /** Dia civil em que passa a valer. */
    effectiveFrom: string;
}

/** Versão gravada da regra de baixa, com o tipo da conta de destino. */
export interface SettlementRuleVersion extends NewSettlementRuleVersion {
    destinationType: SettlementLink["other"]["type"];
}
