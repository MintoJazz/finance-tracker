import "server-only";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeWalletQueries, walletRepository } from "@/domain/wallets/infra/instances";
import { makeGetWallet } from "./use-cases/get-wallet.use-case";
import { makeUpdateWallet } from "./use-cases/update-wallet.use-case";

const walletQueries = makeWalletQueries(balanceAmountQueries.sumByBalance);

export const getWallet = makeGetWallet({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findWalletById: walletQueries.findWalletById,
});

export const updateWallet = makeUpdateWallet({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findByIdAndContextId: walletRepository.findByIdAndContextId,
    update: walletRepository.update,
});
