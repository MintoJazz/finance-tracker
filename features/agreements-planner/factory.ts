import "server-only";
import { cache } from "react";
import { agreementQueries } from "@/domain/agreements/infra/instances";
import { cardQueries } from "@/domain/cards/infra/instances";
import { cycleQueries } from "@/domain/cycles/infra/instances";
import { installmentQueries } from "@/domain/installments/infra/instances";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { recurrenceQueries } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries, spaceQueries } from "@/domain/space/infra/instances";
import { walletQueries } from "@/domain/wallets/infra/instances";
import { civilToLocalMidnight, toCivilString } from "@/lib/civil-date";
import { makeGetPlannerBaseline } from "./use-cases/get-planner-baseline.use-case";
import { makeGetPlannerTotals } from "./use-cases/get-planner-totals.use-case";
import { makeListPlannerCycles } from "./use-cases/list-planner-cycles.use-case";
import { makeListPlannerRecurrences } from "./use-cases/list-planner-recurrences.use-case";
import { makeLoadPlannerCycles, type LoadPlannerCycles } from "./use-cases/load-planner-cycles";

const { findSpaceAccess } = contextMemberQueries;

const loadPlannerCycles = makeLoadPlannerCycles({
    listAgreementAccounts: agreementQueries.listAgreementAccounts,
    listSettlementLinks: agreementQueries.listSettlementLinks,
    findSpaceIdentities: spaceQueries.findSpaceIdentities,
    aggregateCycles: cycleQueries.aggregateCycles,
    listInstallmentParcels: installmentQueries.listInstallmentParcels,
});

const loadPeriodOnce = cache((contextId: number, from: string, to: string, today: string) =>
    loadPlannerCycles(contextId, { period: { from, to } }, civilToLocalMidnight(today)),
);

/** A lista e os totais da mesma página pedem o mesmo período: leem uma vez só por requisição. */
const loadSharedPeriod: LoadPlannerCycles = (contextId, scope, today) =>
    "period" in scope
        ? loadPeriodOnce(contextId, scope.period.from, scope.period.to, toCivilString(today))
        : loadPlannerCycles(contextId, scope, today);

export const listPlannerCycles = makeListPlannerCycles({ findSpaceAccess, loadPlannerCycles: loadSharedPeriod });

export const getPlannerTotals = makeGetPlannerTotals({ findSpaceAccess, loadPlannerCycles: loadSharedPeriod });

export const listPlannerRecurrences = makeListPlannerRecurrences({
    findSpaceAccess,
    listAllRecurrences: recurrenceQueries.listAllRecurrences,
});

export const getPlannerBaseline = makeGetPlannerBaseline({
    findSpaceAccess,
    loadPlannerCycles,
    listAgreementAccounts: agreementQueries.listAgreementAccounts,
    listSettlementLinks: agreementQueries.listSettlementLinks,
    listActiveWallets: walletQueries.listActiveWallets,
    listActiveCards: cardQueries.listActiveCards,
    sumByBalance: balanceAmountQueries.sumByBalance,
});
