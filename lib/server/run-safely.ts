import { DomainError } from "@/lib/domain-error";
import { failure, type Result } from "@/types/result.types";

/**
 * Concern transversal de um use case sem acesso ao espaço (DIR-APP-002): converte `DomainError`
 * em `failure` com a mensagem dele e esconde erro inesperado atrás de uma mensagem genérica.
 */
export async function runSafely<T>(useCase: string, work: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof DomainError) return failure(error.message);

    console.error(`[${useCase}] Falha inesperada:`, error);
    return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
  }
}
