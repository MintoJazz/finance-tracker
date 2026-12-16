import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { walletRepository } from "@/domain/wallets/infra/instances";
import { makeRestoreWallet } from "./use-cases/restore-wallet.use-case";

export const restoreWallet = makeRestoreWallet({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: walletRepository.findByIdAndContextId,
    restore: walletRepository.restore,
});
