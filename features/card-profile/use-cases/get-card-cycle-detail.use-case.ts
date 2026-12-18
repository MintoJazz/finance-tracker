import { mapCycleDetailOutputToCycleDetail } from "@/domain/cycles/core/to-cycle-detail";
import type {
    AggregateCyclesParams,
    AggregatedCycleRow,
    AgreementContextRecord,
    CycleRuleRecord,
    FindCycleRulesInWindowParams,
} from "@/domain/cycles/core/cycle.types";
import {
    cycleNeighborhood,
    cycleRangeAt,
    cycleReference,
    resolveNeighborhood,
    toCycleDetailOutput,
    toCycleSchedule,
} from "@/domain/cycles/core/resolve-cycle-detail";
import type { CycleDetail } from "@/domain/cycles/models/cycle-detail.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetCardCycleDetailDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findAgreementContext: (balanceId: number, contextId: number) => Promise<AgreementContextRecord | null>;
    findCycleRulesInWindow: (params: FindCycleRulesInWindowParams) => Promise<CycleRuleRecord[]>;
    aggregateCycles: (params: AggregateCyclesParams) => Promise<AggregatedCycleRow[]>;
    now?: () => Date;
};

/** Ciclo de um cartão: o pedido ou, sem pedido, o de hoje (ou o mais próximo na vigência). */
export function makeGetCardCycleDetail({
    findSpaceAccess,
    findAgreementContext,
    findCycleRulesInWindow,
    aggregateCycles,
    now = () => new Date(),
}: GetCardCycleDetailDeps) {
    return (session: Session, { cardId, range }: { cardId: number; range?: CycleRange }): Promise<Result<CycleDetail>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "GetCardCycleDetail",
                permission: "canViewBalances",
                deniedMessage: "Sem permissão para visualizar os ciclos deste contexto!",
            },
            findSpaceAccess,
            async () => {
                const { contextId } = session;
                const agreement = await findAgreementContext(cardId, contextId);
                if (!agreement) return failure("Cartão não encontrado.");

                const schedule = toCycleSchedule(agreement);
                const today = now();
                const rulesIn = (window: { from: Date; to: Date }) =>
                    findCycleRulesInWindow({ agreementId: agreement.balanceId, contextId, ...window });

                let requested: CycleRange | null = range ?? null;
                if (!requested) {
                    const reference = cycleReference(today, schedule);
                    requested = cycleRangeAt(reference.date, schedule, await rulesIn(reference.window));
                }
                if (!requested) return failure("Não foi possível resolver o ciclo inicial do cartão.");

                const rules = await rulesIn(cycleNeighborhood(requested));
                if (rules.length === 0) return failure("Nenhuma regra de ciclo configurada para o cartão.");

                const neighborhood = resolveNeighborhood(requested, schedule, rules);
                // Projetado incluso: fatura vazia também retorna, zerada
                const [aggregated] = await aggregateCycles({
                    balanceId: agreement.balanceId,
                    contextId,
                    balanceType: agreement.balanceType,
                    windows: [neighborhood.current],
                    today,
                    isOnce: agreement.frequency === "ONCE",
                    includeProjected: true,
                });
                if (!aggregated) return failure("Não foi possível agregar os dados do ciclo solicitado.");

                return success(
                    mapCycleDetailOutputToCycleDetail(toCycleDetailOutput(agreement, neighborhood, aggregated)),
                );
            },
        );
}
