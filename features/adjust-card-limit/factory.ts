import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { cardRepository, makeCardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeAdjustCardLimit } from "./use-cases/adjust-card-limit.use-case";
import { makeGetCard } from "./use-cases/get-card.use-case";

const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance);

export const getCard = makeGetCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findCardById: cardQueries.findCardById,
});

export const adjustCardLimit = makeAdjustCardLimit({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: cardRepository.findByIdAndContextId,
    runInTransaction: makeRunInTransaction((client) => {
        const agreements = bindAgreementRepository(client);
        return { findContract: agreements.findContract, addAmountEntry: agreements.addAmountEntry };
    }),
});
