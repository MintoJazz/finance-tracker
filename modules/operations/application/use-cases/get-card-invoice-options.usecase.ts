import { startOfDay } from "date-fns";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, Result, success } from "@/types/result.types";
import { CycleOption } from "@/domain/cycles/models/cycle-option.schema";
import { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import type {
    CycleRuleRecord,
    FindCycleRulesInWindowParams,
    AggregateCyclesParams,
} from "@/domain/cycles/core/cycle.types";
import {
    civilToLocalMidnight,
    utcDateToCivil,
} from "@/lib/civil-date";
import { CycleHorizonCalculator } from "@/domain/cycles/core/cycle-horizon.calculator";
import { CycleWindowEngine } from "@/domain/cycles/core/cycle-window.engine";

export interface GetCardInvoiceOptionsInput {
    session: SessionPayload;
    balanceId: number; // Mesmo ID do Agreement
    offset?: number;   // Deslocamento do horizonte (default: 0)
    statuses?: CycleStatus[]; // Opcional (ex: filtrar só abertas/pendentes se quiser)
    today?: Date;
}

export interface CycleReader {
    findCycleRulesInWindow(params: FindCycleRulesInWindowParams): Promise<CycleRuleRecord[]>;
    aggregateCycleOptions(params: AggregateCyclesParams): Promise<CycleOption[]>;
}

export class GetCardInvoiceOptionsUseCase {
    constructor(
        private readonly cycleQueries: CycleReader,
        private readonly getSpaceAccess: ISpaceAccessProvider
    ) {}

    async execute(
        input: GetCardInvoiceOptionsInput
    ): Promise<Result<CycleOption[]>> {
        try {
            const { session, balanceId, offset = 0, statuses } = input;
            const today = startOfDay(input.today ?? new Date());

            // 1. Validação de acesso ao contexto
            const {
                success: accessSuccess,
                data: accessData,
                error,
            } = await this.getSpaceAccess.execute(session);

            if (!accessSuccess || !accessData) {
                console.warn(
                    `[GetCardInvoiceOptionsUseCase] Falha de acesso ao espaço para partyId=${session.partyId}, contextId=${session.contextId}:`,
                    error
                );
                return failure(error ?? "Falha ao validar acesso ao contexto.");
            }

            if (!accessData.canViewBalances) {
                console.warn(
                    `[GetCardInvoiceOptionsUseCase] Permissão canViewBalances negada para partyId=${session.partyId}, contextId=${session.contextId}`
                );
                return failure(
                    "Sem permissão para visualizar as faturas deste contexto!"
                );
            }

            // 2. Calcula o horizonte direto como MONTHLY (sem ir ao banco buscar Agreement!)
            const horizon = CycleHorizonCalculator.calculate({
                frequency: "MONTHLY",
                today,
                offset,
                mode: "CALENDAR_YEAR", // ou "ROLLING" se preferir 12 meses ao redor de hoje
            });

            // 3. Busca as regras de ciclo do cartão no horizonte (+1 de folga para cada lado)
            const rules = await this.cycleQueries.findCycleRulesInWindow({
                agreementId: balanceId,
                contextId: session.contextId,
                from: horizon.from,
                to: horizon.to,
            });

            if (rules.length === 0) {
                return failure("Nenhuma regra de fechamento/vencimento encontrada para este cartão.");
            }

            // 4. Gera as vigências usando a 1ª regra como startsAt sintético
            const windows = CycleWindowEngine.generateWindows({
                agreement: {
                    frequency: "MONTHLY",
                    interval: 1,
                    startsAt: civilToLocalMidnight(utcDateToCivil(rules[0].effectiveFrom)),
                    endsAt: null,
                },
                rules,
                window: horizon,
                anchorMode: "DUE_DATE",
            });

            if (windows.length === 0) {
                return success([]);
            }

            // 5. Agrega no banco como CREDIT e includeProjected = true (para exibir faturas futuras vazias no select),
            // já projetado como CycleOption pela infra
            const options = await this.cycleQueries.aggregateCycleOptions({
                balanceId,
                contextId: session.contextId,
                balanceType: "CREDIT",
                windows,
                today,
                isOnce: false,
                includeProjected: true,
                statuses,
            });

            return success(options);
        } catch (error) {
            console.error("[GetCardInvoiceOptionsUseCase] Falha crítica:", error);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}