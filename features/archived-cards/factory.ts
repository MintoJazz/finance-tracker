import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { makeCardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeListArchivedCards } from "./use-cases/list-archived-cards.use-case";

const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance);

export const listArchivedCards = makeListArchivedCards({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listCardsByContextId: cardQueries.listCardsByContextId,
});
