import type { DbClient } from "@/lib/server/db-client";
import { RecurrencePrismaQueries, type RecurrenceQueriesDeps } from "./repositories/recurrence-prisma.queries";
import { RecurrencePrismaRepository } from "./repositories/recurrence-prisma.repository";

/** O atraso é de `movements` e a subcategoria, de `categories`: a factory liga (DIR-ARQ-024). */
export const makeRecurrenceQueries = (deps: RecurrenceQueriesDeps) => new RecurrencePrismaQueries(deps);
export const recurrenceRepository = new RecurrencePrismaRepository();

export const bindRecurrenceRepository = (client: DbClient) => new RecurrencePrismaRepository(client);
