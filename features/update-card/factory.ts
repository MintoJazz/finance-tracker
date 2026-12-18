import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { cardRepository, makeCardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import {
    hasEntriesAfter,
    resolveEffectiveRule,
    sumEffectiveAmount,
} from "@/modules/agreements/application/services/agreement-ledger";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeGetCard } from "./use-cases/get-card.use-case";
import { makeUpdateCard } from "./use-cases/update-card.use-case";

const ledger = { sumEffectiveAmount, hasEntriesAfter, resolveEffectiveRule };
const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance, ledger);

export const getCard = makeGetCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findCardById: cardQueries.findCardById,
});

export const updateCard = makeUpdateCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: cardRepository.findByIdAndContextId,
    ledger,
    runInTransaction: makeRunInTransaction((client) => bindCardRepository(client)),
});
