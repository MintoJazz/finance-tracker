import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { WalletEntity, WalletRef } from "@/domain/wallets/models/wallet.schema";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RestoreWalletInput } from "../schemas/restore-wallet.schema";

export type RestoreWalletDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<WalletEntity | null>;
    restore: (id: number, contextId: number) => Promise<WalletRef>;
};

export function makeRestoreWallet({ findSpaceAccess, findByIdAndContextId, restore }: RestoreWalletDeps) {
    return (session: Session, data: RestoreWalletInput): Promise<Result<WalletRef>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "RestoreWallet",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para gerenciar as carteiras deste contexto!",
            },
            findSpaceAccess,
            async () => {
                const wallet = await findByIdAndContextId(data.id, session.contextId);
                if (!wallet) return failure("Carteira não encontrada.");
                if (!wallet.isArchived) return failure("Esta carteira não está arquivada.");

                return success(await restore(data.id, session.contextId));
            },
        );
}
