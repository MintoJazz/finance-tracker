import type { ContextMember } from "@/domain/space/models/context-member.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type SwitchSpaceDeps = {
    findMember: (contextId: number, partyId: number) => Promise<ContextMember | null>;
};

/** Confirma que a pessoa é membro ativo do espaço de destino; quem grava a sessão é a action. */
export function makeSwitchSpace({ findMember }: SwitchSpaceDeps) {
    return (session: Session, targetContextId: number): Promise<Result<{ contextId: number }>> =>
        runSafely("SwitchSpace", async () => {
            const member = await findMember(targetContextId, session.partyId);
            if (member?.status !== "ACTIVE") return failure("Você não tem permissão para acessar este espaço financeiro.");

            return success({ contextId: targetContextId });
        });
}
