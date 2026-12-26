import { compileOperation } from "@/domain/operations/core/compiler";
import { contextsOf, executePlan, type NodeHandlers } from "@/domain/operations/core/execute-plan";
import { INTENT_RULES, type AnyIntentRule } from "@/domain/operations/core/intents";
import type { DraftShape } from "@/domain/operations/core/intents/intent.types";
import { composeDraftSchema } from "@/domain/operations/core/schema";
import type { PlanResult } from "@/domain/operations/models/operation-plan";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type ExecuteOperationDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    /** Abre a transação e entrega os handlers já ligados a ela. */
    runInTransaction: RunInTransaction<NodeHandlers>;
    rules?: readonly AnyIntentRule[];
};

/**
 * Executa uma operação: valida o rascunho de novo, compila o plano, confere o acesso a cada espaço
 * do plano e grava tudo numa transação só. O servidor não conhece as extensões, só as regras.
 */
export function makeExecuteOperation({ findSpaceAccess, runInTransaction, rules = INTENT_RULES }: ExecuteOperationDeps) {
    const schema = composeDraftSchema(rules);

    return (session: Session, input: unknown): Promise<Result<PlanResult>> =>
        runWithSpaceAccess(session, { useCase: "ExecuteOperation", permission: "canManageBalances", deniedMessage: "Sem permissão para registrar operações neste contexto!" }, findSpaceAccess, async () => {
            const parsed = schema.safeParse(input);
            if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados da operação inválidos.");

            const plan = compileOperation(parsed.data as DraftShape, rules);

            for (const contextId of contextsOf(plan, session.contextId)) {
                if (contextId === session.contextId) continue;
                const access = await findSpaceAccess(contextId, session.partyId);
                if (!access?.canManageBalances) return failure("Sem permissão para registrar operações em um dos espaços desta operação!");
            }

            return success(await runInTransaction((handlers) => executePlan(plan, handlers, session.contextId)));
        });
}
