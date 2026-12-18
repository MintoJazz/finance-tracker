import type { CardEntity, CardRef } from "@/domain/cards/models/card.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { ArchiveCardInput } from "../schemas/archive-card.schema";

export type ArchiveCardDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<CardEntity | null>;
    archive: (id: number, contextId: number) => Promise<CardRef>;
};

export function makeArchiveCard({ findSpaceAccess, findByIdAndContextId, archive }: ArchiveCardDeps) {
    return (session: Session, { id }: ArchiveCardInput): Promise<Result<CardRef>> =>
        runWithSpaceAccess(
            session,
            { useCase: "ArchiveCard", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os cartões deste contexto!" },
            findSpaceAccess,
            async () => {
                const card = await findByIdAndContextId(id, session.contextId);
                if (!card) return failure("Cartão não encontrado.");
                if (card.isArchived) return failure("Este cartão já está arquivado.");

                return success(await archive(id, session.contextId));
            },
        );
}
