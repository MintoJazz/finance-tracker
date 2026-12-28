import { startOfDay } from "date-fns";
import type { AggregateCyclesParams, AggregatedCycleRow, CycleRuleRecord, FindCycleRulesInWindowParams } from "@/domain/cycles/core/cycle.types";
import { resolveCycleHorizon } from "@/domain/cycles/core/resolve-cycle-horizon";
import { CycleWindowEngine } from "@/domain/cycles/core/cycle-window.engine";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import { toRecurrenceCycleItem } from "@/domain/recurrences/core/recurrence-cycle-item";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import { civilToLocalMidnight } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RecurrenceCycleFilters, RecurrenceCycleStatusFilter } from "../schemas/recurrence-profile-search-params.schema";

export interface RecurrenceCycles {
    horizon: MacroHorizonInfo;
    cycles: CycleListItem[];
}

export type GetRecurrenceCyclesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findRecurrenceById: (id: number, contextId: number) => Promise<RecurrenceDetails | null>;
    findCycleRulesInWindow: (params: FindCycleRulesInWindowParams) => Promise<CycleRuleRecord[]>;
    aggregateCycles: (params: AggregateCyclesParams) => Promise<AggregatedCycleRow[]>;
    now?: () => Date;
};

const STATUS_FILTERS: Record<RecurrenceCycleStatusFilter, CycleStatus[] | undefined> = {
    ALL: undefined,
    OVERDUE: ["OVERDUE"],
    PAID: ["PAID", "SETTLED"],
    PENDING: ["PENDING", "PARTIAL", "OPEN"],
};

export function makeGetRecurrenceCycles({
    findSpaceAccess,
    findRecurrenceById,
    findCycleRulesInWindow,
    aggregateCycles,
    now = () => new Date(),
}: GetRecurrenceCyclesDeps) {
    return (session: Session, id: number, filters: Partial<RecurrenceCycleFilters> = {}): Promise<Result<RecurrenceCycles>> =>
        runWithSpaceAccess(session, { useCase: "GetRecurrenceCycles", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os ciclos deste contexto!" }, findSpaceAccess, async () => {
            const recurrence = await findRecurrenceById(id, session.contextId);
            if (!recurrence) return failure("Recorrência não encontrada.");

            const today = startOfDay(now());
            const { from, to, horizon } = resolveCycleHorizon({ agreement: recurrence, filters, today });

            const rules = await findCycleRulesInWindow({ agreementId: id, contextId: session.contextId, from, to });
            if (rules.length === 0) return success({ horizon, cycles: [] });

            const windows = CycleWindowEngine.generateWindows({
                agreement: {
                    frequency: recurrence.frequency,
                    interval: recurrence.interval,
                    startsAt: recurrence.startsAt ? civilToLocalMidnight(recurrence.startsAt) : today,
                    endsAt: recurrence.endsAt ? civilToLocalMidnight(recurrence.endsAt) : null,
                },
                rules,
                window: { from, to },
                anchorMode: recurrence.endsAt ? "OVERLAP" : "DUE_DATE",
            });
            if (windows.length === 0) return success({ horizon, cycles: [] });

            const rows = await aggregateCycles({
                balanceId: id,
                contextId: session.contextId,
                balanceType: recurrence.direction === "CREDIT" ? "RECEIVABLE" : "PAYABLE",
                windows,
                today,
                isOnce: false,
                includeProjected: filters.includeProjected !== false,
                // Sem projeção no passado: ciclo vencido sem lançamento não entra na lista (DIR-DOM-018).
                includeUnrecorded: false,
                statuses: STATUS_FILTERS[filters.status ?? "ALL"],
            });

            return success({ horizon, cycles: rows.map((row) => toRecurrenceCycleItem(row, recurrence.direction)) });
        });
}
