import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { WalletEntity, WalletRef } from "@/domain/wallets/models/wallet.schema";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { UpdateWalletInput } from "../schemas/update-wallet.schema";

export type UpdateWalletDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<WalletEntity | null>;
    update: (id: number, contextId: number, data: { name: string }) => Promise<WalletRef>;
};

export function makeUpdateWallet({ findSpaceAccess, findByIdAndContextId, update }: UpdateWalletDeps) {
    return (session: Session, data: UpdateWalletInput): Promise<Result<WalletRef>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "UpdateWallet",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para gerenciar as carteiras deste contexto!",
            },
            findSpaceAccess,
            async () => {
                const wallet = await findByIdAndContextId(data.id, session.contextId);
                if (!wallet) return failure("Carteira não encontrada.");
                if (wallet.isArchived) return failure("Não é possível editar uma carteira arquivada.");

                return success(await update(data.id, session.contextId, { name: data.name }));
            },
        );
}
