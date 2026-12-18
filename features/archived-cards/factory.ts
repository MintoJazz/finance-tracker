import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { makeCardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import {
    hasEntriesAfter,
    resolveEffectiveRule,
    sumEffectiveAmount,
} from "@/modules/agreements/application/services/agreement-ledger";
import { makeListArchivedCards } from "./use-cases/list-archived-cards.use-case";

const ledger = { sumEffectiveAmount, hasEntriesAfter, resolveEffectiveRule };
const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance, ledger);

export const listArchivedCards = makeListArchivedCards({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listCardsByContextId: cardQueries.listCardsByContextId,
});
