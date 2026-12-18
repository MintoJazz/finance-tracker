import type { CardEntity, CardRef } from "@/domain/cards/models/card.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RestoreCardInput } from "../schemas/restore-card.schema";

export type RestoreCardDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<CardEntity | null>;
    restore: (id: number, contextId: number) => Promise<CardRef>;
};

export function makeRestoreCard({ findSpaceAccess, findByIdAndContextId, restore }: RestoreCardDeps) {
    return (session: Session, { id }: RestoreCardInput): Promise<Result<CardRef>> =>
        runWithSpaceAccess(
            session,
            { useCase: "RestoreCard", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os cartões deste contexto!" },
            findSpaceAccess,
            async () => {
                const card = await findByIdAndContextId(id, session.contextId);
                if (!card) return failure("Cartão não encontrado.");
                if (!card.isArchived) return failure("Este cartão não está arquivado.");

                return success(await restore(id, session.contextId));
            },
        );
}
