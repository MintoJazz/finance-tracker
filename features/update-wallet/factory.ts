import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { walletQueries, walletRepository } from "@/domain/wallets/infra/instances";
import { makeGetWallet } from "./use-cases/get-wallet.use-case";
import { makeUpdateWallet } from "./use-cases/update-wallet.use-case";

export const getWallet = makeGetWallet({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findWalletById: walletQueries.findWalletById,
});

export const updateWallet = makeUpdateWallet({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: walletRepository.findByIdAndContextId,
    update: walletRepository.update,
});
