import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { makeCardQueries } from "@/domain/cards/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { AgreementFactory } from "@/modules/agreements/infra/factories/agreement.factory";
import { makeGetCard } from "./use-cases/get-card.use-case";

const cardQueries = makeCardQueries(balanceAmountQueries.sumByBalance);

export const getCard = makeGetCard({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findCardById: cardQueries.findCardById,
});

/** O ajuste é de `agreements`, ainda legado: sem use case próprio até ele migrar. */
export const adjustCardDeadlines = (
    input: Omit<Parameters<ReturnType<typeof AgreementFactory.makeAdjustAgreementDeadlinesUseCase>["execute"]>[0], "scope">,
) => AgreementFactory.makeAdjustAgreementDeadlinesUseCase().execute({ ...input, scope: "CARD" });
