import "server-only";
import { cardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { cyclePeriodFetcher, cycleQueries } from "@/domain/cycles/infra/instances";
import { makeCardStatementQueries, movementRepository } from "@/domain/movements/infra/instances";
import { makeGetCardCycleDetail } from "./use-cases/get-card-cycle-detail.use-case";
import { makeGetCardDetails } from "./use-cases/get-card-details.use-case";
import { makeListCardStatementEntries } from "./use-cases/list-card-statement-entries.use-case";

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
    listLiveEntries: movementRepository.listLiveEntries,
});

export const listCardStatementEntries = makeListCardStatementEntries({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findCardById: cardQueries.findCardById,
    listStatement: statementQueries.list,
    statementTypeOptions: statementQueries.typeOptions,
});
