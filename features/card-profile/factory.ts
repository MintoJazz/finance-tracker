import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { makeCardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import {
    hasEntriesAfter,
    resolveEffectiveRule,
    sumEffectiveAmount,
} from "@/modules/agreements/application/services/agreement-ledger";
import { cyclePeriodFetcher, cycleQueries } from "@/domain/cycles/infra/instances";
import { makeCardStatementQueries } from "@/domain/movements/infra/instances";
import { makeGetCardCycleDetail } from "./use-cases/get-card-cycle-detail.use-case";
import { makeGetCardDetails } from "./use-cases/get-card-details.use-case";
import { makeListCardStatementEntries } from "./use-cases/list-card-statement-entries.use-case";

const ledger = { sumEffectiveAmount, hasEntriesAfter, resolveEffectiveRule };
const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance, ledger);

const statementQueries = makeCardStatementQueries(cyclePeriodFetcher);

export const getCardDetails = makeGetCardDetails({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findCardDetailsById: cardQueries.findCardDetailsById,
});

export const getCardCycleDetail = makeGetCardCycleDetail({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findAgreementContext: cycleQueries.findAgreementContext,
    findCycleRulesInWindow: cycleQueries.findCycleRulesInWindow,
    aggregateCycles: cycleQueries.aggregateCycles,
});

export const listCardStatementEntries = makeListCardStatementEntries({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findCardById: cardQueries.findCardById,
    listStatement: statementQueries.list,
    statementTypeOptions: statementQueries.typeOptions,
});
