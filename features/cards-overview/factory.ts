import "server-only";
import { cardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeListCards } from "./use-cases/list-cards.use-case";

export const listCards = makeListCards({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listCardsByContextId: cardQueries.listCardsByContextId,
});
