import type { CardFormValues, CardRef } from "@/domain/cards/models/card.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type CreateCardDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    create: (data: CardFormValues & { contextId: number; startsOn: string }) => Promise<CardRef>;
};

export function makeCreateCard({ findSpaceAccess, create }: CreateCardDeps) {
    return (session: Session, data: CardFormValues): Promise<Result<CardRef>> =>
        runWithSpaceAccess(
            session,
            { useCase: "CreateCard", permission: "canManageBalances", deniedMessage: "Sem permissão para criar cartões neste contexto!" },
            findSpaceAccess,
            async () =>
                success(await create({ ...data, contextId: session.contextId, startsOn: toCivilString(new Date()) })),
        );
}
