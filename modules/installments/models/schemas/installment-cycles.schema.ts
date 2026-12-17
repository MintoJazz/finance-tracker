import { z } from "zod";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { MacroHorizonInfo } from "@/modules/cycles/models/cycle-horizon.schema";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";

export const InstallmentCycleFiltersSchema = z.object({
    /** Blocos de 12 meses a partir da janela inicial: 0 = inicial, -1 = anterior, +1 = próximo. */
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
 * Parcelas da janela de 12 meses exibida (ano dinâmico), em ordem de vencimento.
 *
 * - Na parcela em fatura, `dueDate` é o vencimento da fatura em que ela caiu, não a data da parcela.
 *   Ela não tem valor secundário (`paid` e `transferred` nulos): vai inteira para a fatura, e a
 *   situação já diz se está transferida, paga ou atrasada.
 * - Os blocos de 12 meses partem do mês da 1ª parcela (1..12, 13..24, ...), de modo que
 *   parcelamentos de até 12x ficam sempre numa única página.
 * - A janela inicial (`offset = 0`) abre no bloco que contém `nextDueDate` (1ª atrasada ou próxima
 *   em aberto); quando quitado, abre no último bloco (que contém `endsAt`).
 * - A parcela pertence à janela que contém seu `dueDate` (`[horizon.from, horizon.to]`).
 * - O horizonte para nos blocos que contêm a primeira e a última parcela. Um `offset` fora desse
 *   intervalo cai no bloco mais próximo, e `horizon.offset` diz qual foi usado.
 */
export interface InstallmentCyclesResult {
    horizon: MacroHorizonInfo;
    cycles: CycleListItem[];
}
