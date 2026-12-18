import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetCardDetailsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findCardDetailsById: (id: number, contextId: number) => Promise<CardDetails | null>;
};

/** `success(null)` quando o cartão não existe no contexto; `failure` é recusa ou falha. */
export function makeGetCardDetails({ findSpaceAccess, findCardDetailsById }: GetCardDetailsDeps) {
    return (session: Session, id: number): Promise<Result<CardDetails | null>> =>
        runWithSpaceAccess(
            session,
            { useCase: "GetCardDetails", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os cartões deste contexto!" },
            findSpaceAccess,
            async () => success(await findCardDetailsById(id, session.contextId)),
        );
}
