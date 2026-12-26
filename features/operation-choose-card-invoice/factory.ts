import "server-only";
import { cycleQueries } from "@/domain/cycles/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeGetCardInvoices } from "./use-cases/get-card-invoices.use-case";

export const getCardInvoices = makeGetCardInvoices({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findCycleRulesInWindow: cycleQueries.findCycleRulesInWindow,
    aggregateCycleOptions: cycleQueries.aggregateCycleOptions,
});
