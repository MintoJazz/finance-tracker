import { UNEXPECTED_ERROR_DESCRIPTION } from "@/lib/result-feedback"
import { failure, type Result } from "@/types/result.types"

/** Chama a action e transforma falha de rede em recusa comum: as telas de acesso mostram as duas no mesmo lugar. */
export async function runAuthAction<T>(action: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await action()
  } catch (error) {
    console.error("[runAuthAction] Erro inesperado:", error)
    return failure(UNEXPECTED_ERROR_DESCRIPTION)
  }
}
