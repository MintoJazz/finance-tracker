import type { AggregatedCycleRow } from "@/domain/cycles/core/cycle.types";
import type { AggregateCyclesParams } from "@/domain/cycles/core/cycle.types";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { IRecurrenceCycleListQueries } from "../../application/interfaces/recurrence-cycle-list-queries.interface";
import { RecurrenceCycleItemMapper } from "../mappers/recurrence-cycle-item.mapper";

/** O que a lista usa do agregador comum de `cycles`. */
export interface CycleAggregator {
    aggregate(params: AggregateCyclesParams): Promise<AggregatedCycleRow[]>;
}

export class RecurrenceCycleListPrismaQueries implements IRecurrenceCycleListQueries {
    constructor(private readonly fetcher: CycleAggregator) {}

    async list(params: AggregateCyclesParams): Promise<CycleListItem[]> {
        const rows = await this.fetcher.aggregate(params);
        return rows.map(RecurrenceCycleItemMapper.toListItem);
    }
}
