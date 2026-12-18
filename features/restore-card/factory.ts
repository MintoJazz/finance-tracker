import "server-only";
import { cardRepository } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRestoreCard } from "./use-cases/restore-card.use-case";

export const restoreCard = makeRestoreCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: cardRepository.findByIdAndContextId,
    restore: cardRepository.restore,
});
