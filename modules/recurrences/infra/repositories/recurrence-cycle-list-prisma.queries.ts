import type { AggregateCyclesParams } from "@/modules/cycles/application/interfaces/cycle-queries.interface";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import { CycleAggregationPrismaFetcher } from "@/modules/cycles/infra/repositories/cycle-aggregation-prisma.fetcher";
import type { IRecurrenceCycleListQueries } from "../../application/interfaces/recurrence-cycle-list-queries.interface";
import { RecurrenceCycleItemMapper } from "../mappers/recurrence-cycle-item.mapper";

export class RecurrenceCycleListPrismaQueries implements IRecurrenceCycleListQueries {
    constructor(private readonly fetcher: CycleAggregationPrismaFetcher) {}

    async list(params: AggregateCyclesParams): Promise<CycleListItem[]> {
        const rows = await this.fetcher.aggregate(params);
        return rows.map(RecurrenceCycleItemMapper.toListItem);
    }
}
