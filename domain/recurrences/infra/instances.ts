import type { DbClient } from "@/lib/server/db-client";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { overdueBalanceQueries } from "@/domain/movements/infra/instances";
import { RecurrencePrismaQueries, type RecurrenceQueriesDeps } from "./repositories/recurrence-prisma.queries";
import { RecurrencePrismaRepository } from "./repositories/recurrence-prisma.repository";

/** O construtor serve a testes e casos especiais; as factories usam `recurrenceQueries`. */
export const makeRecurrenceQueries = (deps: RecurrenceQueriesDeps) => new RecurrencePrismaQueries(deps);
/** O atraso é de `movements` e a subcategoria, de `categories`, domínios base (DEC-029). */
export const recurrenceQueries = makeRecurrenceQueries({
    findOverdueBalanceIds: overdueBalanceQueries.findOverdueBalanceIds,
    toSubcategoryOption,
});
export const recurrenceRepository = new RecurrencePrismaRepository();

export const bindRecurrenceRepository = (client: DbClient) => new RecurrencePrismaRepository(client);
