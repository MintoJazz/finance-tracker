import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { walletRepository } from "@/domain/wallets/infra/instances";
import { makeCreateWallet } from "./use-cases/create-wallet.use-case";

export const createWallet = makeCreateWallet({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    create: walletRepository.create,
});
