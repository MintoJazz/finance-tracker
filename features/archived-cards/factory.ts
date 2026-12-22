import "server-only";
import { cardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeListArchivedCards } from "./use-cases/list-archived-cards.use-case";

export const listArchivedCards = makeListArchivedCards({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listCardsByContextId: cardQueries.listCardsByContextId,
});
