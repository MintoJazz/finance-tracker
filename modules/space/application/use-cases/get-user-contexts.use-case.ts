import { failure, success, Result } from "@/types/result.types";
import type { UserContextOption } from "@/domain/space/models/user-context-option.schema";

export interface GetUserContextsDTO {
  partyId: number;
}

export class GetUserContextsUseCase {
  constructor(
    private readonly contextRepository: { findActiveByParty(partyId: number): Promise<UserContextOption[]> }
  ) {}

  async execute({ partyId }: GetUserContextsDTO): Promise<Result<UserContextOption[]>> {
    try {
      if (!partyId || partyId <= 0) {
        return failure("Identificador de usuário inválido.");
      }

      const contexts = await this.contextRepository.findActiveByParty(partyId);
      return success(contexts ?? []);
    } catch (error) {
      console.error("[GetUserContextsUseCase] Falha ao buscar contextos do usuário:", error);
      return failure("Ocorreu um erro ao carregar os contextos do usuário.");
    }
  }
}
