import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { makeCardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeListCards } from "./use-cases/list-cards.use-case";

const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance);

export const listCards = makeListCards({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listCardsByContextId: cardQueries.listCardsByContextId,
});
