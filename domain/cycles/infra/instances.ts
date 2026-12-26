import type { DbClient } from "@/lib/server/db-client";
import { CycleAggregationPrismaFetcher } from "./repositories/cycle-aggregation-prisma.fetcher";
import { CyclePeriodPrismaFetcher } from "./repositories/cycle-period-prisma.fetcher";
import { CyclePrismaQueries } from "./repositories/cycle-prisma.queries";

export const cycleQueries = new CyclePrismaQueries();
export const cycleAggregationFetcher = new CycleAggregationPrismaFetcher();
export const cyclePeriodFetcher = new CyclePeriodPrismaFetcher();

export const bindCycleQueries = (client: DbClient) => new CyclePrismaQueries(client);

export const bindCyclePeriodFetcher = (client: DbClient) => new CyclePeriodPrismaFetcher(client);
