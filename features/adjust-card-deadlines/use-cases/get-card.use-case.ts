import type { CardSummary } from "@/domain/cards/models/card.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetCardDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findCardById: (id: number, contextId: number) => Promise<CardSummary | null>;
};

/** `success(null)` quando o cartão não existe no contexto; `failure` é recusa ou falha. */
export function makeGetCard({ findSpaceAccess, findCardById }: GetCardDeps) {
    return (session: Session, id: number): Promise<Result<CardSummary | null>> =>
        runWithSpaceAccess(
            session,
            { useCase: "GetCard", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os cartões deste contexto!" },
            findSpaceAccess,
            async () => success(await findCardById(id, session.contextId)),
        );
}
