import { failure, success, type Result } from "@/types/result.types";
import type { Profile } from "@/modules/auth/models/profile.schema";
import type { UserContextData } from "@/modules/auth/models/user-context.schema";
import type { UserContextOption } from "@/domain/space/models/user-context-option.schema";

export interface GetUserContextDTO {
  partyId: number;
  /** Espaço ativo da sessão. */
  contextId: number;
}

/** Porta do use case de perfil (`GetProfileUseCase`). */
export interface ProfileReader {
  execute(input: { partyId: number }): Promise<Result<Profile>>;
}

/** Porta do use case de espaços do usuário (`GetUserContextsUseCase`, módulo `space`). */
export interface UserContextsReader {
  execute(input: { partyId: number }): Promise<Result<UserContextOption[]>>;
}

/** Perfil + espaços do usuário logado, para o layout privado. */
export class GetUserContextUseCase {
  constructor(
    private readonly profileReader: ProfileReader,
    private readonly contextsReader: UserContextsReader,
  ) {}

  async execute({ partyId, contextId }: GetUserContextDTO): Promise<Result<UserContextData>> {
    try {
      const [profileResult, contextsResult] = await Promise.all([
        this.profileReader.execute({ partyId }),
        this.contextsReader.execute({ partyId }),
      ]);

      if (!profileResult.success) return failure(profileResult.error);
      if (!contextsResult.success) return failure(contextsResult.error);

      return success({
        profile: profileResult.data,
        contexts: contextsResult.data,
        activeContextId: contextId,
      });
    } catch (error) {
      console.error("[GetUserContextUseCase] Falha ao carregar contexto do usuário:", error);
      return failure("Ocorreu um erro ao carregar os dados do usuário.");
    }
  }
}
