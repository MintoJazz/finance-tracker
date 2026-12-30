import "server-only";
import { agreementQueries } from "@/domain/agreements/infra/instances";
import { cardQueries } from "@/domain/cards/infra/instances";
import { cycleQueries } from "@/domain/cycles/infra/instances";
import { installmentQueries } from "@/domain/installments/infra/instances";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { recurrenceQueries } from "@/domain/recurrences/infra/instances";
import { contextMemberQueries, spaceQueries } from "@/domain/space/infra/instances";
import { walletQueries } from "@/domain/wallets/infra/instances";
import { makeGetPlannerSimulation } from "./use-cases/get-planner-simulation.use-case";
import { makeGetPlannerTotals } from "./use-cases/get-planner-totals.use-case";
import { makeListPlannerCycles } from "./use-cases/list-planner-cycles.use-case";
import { makeListPlannerRecurrences } from "./use-cases/list-planner-recurrences.use-case";
import { makeLoadOpenWithPeople } from "./use-cases/load-open-with-people";
import { makeLoadPlannerCycles } from "./use-cases/load-planner-cycles";

const { findSpaceAccess } = contextMemberQueries;

const loadPlannerCycles = makeLoadPlannerCycles({
    listAgreementAccounts: agreementQueries.listAgreementAccounts,
    listSettlementLinks: agreementQueries.listSettlementLinks,
    findSpaceIdentities: spaceQueries.findSpaceIdentities,
    aggregateCycles: cycleQueries.aggregateCycles,
    listInstallmentParcels: installmentQueries.listInstallmentParcels,
});

export const listPlannerCycles = makeListPlannerCycles({ findSpaceAccess, loadPlannerCycles });

export const getPlannerTotals = makeGetPlannerTotals({ findSpaceAccess, loadPlannerCycles });

export const listPlannerRecurrences = makeListPlannerRecurrences({
    findSpaceAccess,
    listAllRecurrences: recurrenceQueries.listAllRecurrences,
});

export const getPlannerSimulation = makeGetPlannerSimulation({
    findSpaceAccess,
    loadPlannerCycles,
    listActiveWallets: walletQueries.listActiveWallets,
    listActiveCards: cardQueries.listActiveCards,
    sumByBalance: balanceAmountQueries.sumByBalance,
    loadOpenWithPeople: makeLoadOpenWithPeople({
        listAgreementAccounts: agreementQueries.listAgreementAccounts,
        listSettlementLinks: agreementQueries.listSettlementLinks,
        sumByBalance: balanceAmountQueries.sumByBalance,
    }),
});
