import { failure, type Result } from "@/types/result.types";
import { runSafely } from "./run-safely";
import type { Session } from "@/types/session.types";

export interface SpaceAccessOptions<TPermission extends string> {
  /** Nome do use case, usado nos logs. */
  useCase: string;
  permission: TPermission;
  /** Mensagem devolvida quando não há vínculo ativo ou falta a permissão. */
  deniedMessage: string;
}

/** Forma de `findSpaceAccess` (domain/space/infra), declarada sem importar o domínio. */
export type FindSpaceAccess<TPermission extends string> = (
  contextId: number,
  partyId: number,
) => Promise<Record<TPermission, boolean> | null>;

/**
 * Concerns transversais de um use case com acesso ao espaço (DIR-APP-003): checa acesso e
 * permissão, registra a negação, converte `DomainError` e esconde erro inesperado.
 */
export async function runWithSpaceAccess<TPermission extends string, T>(
  session: Session,
  { useCase, permission, deniedMessage }: SpaceAccessOptions<TPermission>,
  findSpaceAccess: FindSpaceAccess<NoInfer<TPermission>>,
  work: () => Promise<Result<T>>,
): Promise<Result<T>> {
  const { partyId, contextId } = session;
  return runSafely(useCase, async () => {
    const access = await findSpaceAccess(contextId, partyId);
    if (!access?.[permission]) {
      const reason = access ? `sem a permissão ${permission}` : "sem vínculo ativo";
      console.warn(`[${useCase}] Acesso negado (${reason}): partyId=${partyId}, contextId=${contextId}`);
      return failure(deniedMessage);
    }

    return work();
  });
}
