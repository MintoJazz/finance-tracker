import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { walletRepository } from "@/domain/wallets/infra/instances";
import { makeArchiveWallet } from "./use-cases/archive-wallet.use-case";

export const archiveWallet = makeArchiveWallet({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: walletRepository.findByIdAndContextId,
    archive: walletRepository.archive,
});
