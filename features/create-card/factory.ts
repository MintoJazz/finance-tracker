import "server-only";
import { cardRepository } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeCreateCard } from "./use-cases/create-card.use-case";

export const createCard = makeCreateCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    create: cardRepository.create,
});
