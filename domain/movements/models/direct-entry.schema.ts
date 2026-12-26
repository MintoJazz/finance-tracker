import { z } from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** Sentido do lançamento direto, do ponto de vista da conta: pagar tira dela, receber coloca nela. */
export const DirectEntryNatureSchema = z.enum(["PAY", "RECEIVE"]);
export type DirectEntryNature = z.infer<typeof DirectEntryNatureSchema>;

/**
 * Lançamento direto novo (conta × contrapartida), como o dono do razão o recebe. Datas civis
 * (`DIR-ARQ-002`); o valor é positivo, em centavos, e o sinal nasce da natureza (`DIR-DB-023`).
 */
export const NewDirectEntrySchema = z.object({
    nature: DirectEntryNatureSchema,
    accountId: idSchema(),
    counterpartId: idSchema(),
    amount: z.number({ error: "Informe o valor da operação" }).int("O valor deve ser em centavos").positive("O valor deve ser maior que zero"),
    description: z.string({ error: "Informe uma descrição para a operação" }).trim().min(1, "Informe uma descrição para a operação").max(120, "A descrição deve ter no máximo 120 caracteres"),
    dueDate: CivilDateSchema,
    /** Sem ela, a competência é o vencimento. */
    competenceDate: CivilDateSchema.nullish(),
});

export type NewDirectEntry = z.infer<typeof NewDirectEntrySchema>;

/** Um movimento do lançamento: valor assinado em centavos. `direction` é o legado, gravado junto. */
export type DirectEntryMovement = { balanceId: number; amount: number; direction: "DEBIT" | "CREDIT" };

/** O lançamento pronto para gravar: dois movimentos de soma zero (`DIR-DB-024`). */
export type DirectEntryRecord = {
    description: string;
    type: "DIRECT";
    dueDate: string;
    competenceDate: string;
    movements: [DirectEntryMovement, DirectEntryMovement];
};
