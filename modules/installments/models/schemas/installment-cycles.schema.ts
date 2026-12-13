import { z } from "zod";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { MacroHorizonInfo } from "@/modules/cycles/models/cycle-horizon.schema";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";

export const InstallmentCycleFiltersSchema = z.object({
    /** Anos a partir do atual: 0 = este ano, -1 = anterior, +1 = próximo. */
    offset: z.coerce.number().int().default(0),
});

export type InstallmentCycleFilters = z.infer<typeof InstallmentCycleFiltersSchema>;

export interface GetInstallmentCyclesInput {
    session: SessionPayload;
    balanceId: number;
    filters?: Partial<InstallmentCycleFilters>;
    today?: Date;
}

/**
 * Parcelas do ano exibido, em ordem de vencimento.
 *
 * - Na parcela em fatura, `dueDate` é o vencimento da fatura em que ela caiu, não a data da parcela.
 *   Ela não tem valor secundário (`paid` e `transferred` nulos): vai inteira para a fatura, e a
 *   situação já diz se está transferida, paga ou atrasada.
 * - A parcela pertence ao ano do seu `dueDate`.
 * - O horizonte para no primeiro e no último ano com parcelas. Um `offset` fora desse intervalo
 *   (inclusive o padrão) cai no ano mais próximo, e `horizon.offset` diz qual foi usado.
 */
export interface InstallmentCyclesResult {
    horizon: MacroHorizonInfo;
    cycles: CycleListItem[];
}
