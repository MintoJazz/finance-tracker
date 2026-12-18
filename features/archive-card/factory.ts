import "server-only";
import { cardRepository } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeArchiveCard } from "./use-cases/archive-card.use-case";

export const archiveCard = makeArchiveCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: cardRepository.findByIdAndContextId,
    archive: cardRepository.archive,
});
