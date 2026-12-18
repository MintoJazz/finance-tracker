import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { cardRepository, makeCardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeGetCard } from "./use-cases/get-card.use-case";
import { makeUpdateCard } from "./use-cases/update-card.use-case";

const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance);

export const getCard = makeGetCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findCardById: cardQueries.findCardById,
});

export const updateCard = makeUpdateCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: cardRepository.findByIdAndContextId,
    runInTransaction: makeRunInTransaction((client) => {
        const agreements = bindAgreementRepository(client);
        return {
            rename: bindCardRepository(client).rename,
            findContract: agreements.findContract,
            addAmountEntry: agreements.addAmountEntry,
            saveRule: agreements.saveRule,
        };
    }),
});
