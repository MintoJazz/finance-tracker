import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { WalletEntity, WalletRef } from "@/domain/wallets/models/wallet.schema";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { ArchiveWalletInput } from "../schemas/archive-wallet.schema";

export type ArchiveWalletDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<WalletEntity | null>;
    archive: (id: number, contextId: number) => Promise<WalletRef>;
};

export function makeArchiveWallet({ findSpaceAccess, findByIdAndContextId, archive }: ArchiveWalletDeps) {
    return (session: Session, data: ArchiveWalletInput): Promise<Result<WalletRef>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "ArchiveWallet",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para gerenciar as carteiras deste contexto!",
            },
            findSpaceAccess,
            async () => {
                const wallet = await findByIdAndContextId(data.id, session.contextId);
                if (!wallet) return failure("Carteira não encontrada.");
                if (wallet.isArchived) return failure("Esta carteira já está arquivada.");

                return success(await archive(data.id, session.contextId));
            },
        );
}
