import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeWalletQueries } from "@/domain/wallets/infra/instances";
// Aresta temporária (DIR-ARQ-023): o extrato some daqui quando `movements` migrar.
import { MovementFactory } from "@/modules/movements/infra/factories/movement.factory";
import type { WalletMovementFilters } from "@/modules/movements/models/wallet-movement.schema";
import type { PageRequest } from "@/types/pagination.types";
import type { Session } from "@/types/session.types";
import { makeGetWalletDetails } from "./use-cases/get-wallet-details.use-case";

const walletQueries = makeWalletQueries(balanceAmountQueries.sumByBalance);

export const getWalletDetails = makeGetWalletDetails({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findWalletDetailsById: walletQueries.findWalletDetailsById,
});

export const getWalletStatement = (
    session: Session,
    input: { walletId: number; pageRequest: PageRequest; filter: WalletMovementFilters },
) => MovementFactory.makeGetWalletStatementUseCase().execute({ session, ...input });
