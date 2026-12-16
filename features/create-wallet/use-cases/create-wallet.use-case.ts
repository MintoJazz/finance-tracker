import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { WalletRef } from "@/domain/wallets/models/wallet.schema";
import type { Result } from "@/types/result.types";
import { success } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { CreateWalletInput } from "../schemas/create-wallet.schema";

export type CreateWalletDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    create: (data: { contextId: number; name: string }) => Promise<WalletRef>;
};

export function makeCreateWallet({ findSpaceAccess, create }: CreateWalletDeps) {
    return (session: Session, data: CreateWalletInput): Promise<Result<WalletRef>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "CreateWallet",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para criar carteiras neste contexto!",
            },
            findSpaceAccess,
            async () => success(await create({ contextId: session.contextId, name: data.name })),
        );
}
