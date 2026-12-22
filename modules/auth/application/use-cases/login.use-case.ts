import { failure, success } from "@/types/result.types";
import { LoginSchema, LoginFormType } from "@/modules/auth/models/login.schema";
import { IAuthRepository } from "@/modules/auth/application/interfaces/auth-repository.interface";
import { IPasswordHasher } from "@/modules/auth/application/interfaces/password-hasher.interface";

export class LoginUseCase {
    constructor(
        private readonly authRepo: IAuthRepository,
        private readonly hasher: IPasswordHasher,
        private readonly contextRepo: {
            findDefaultByParty(partyId: number): Promise<{ contextId: number } | null>
            findActiveByParty(partyId: number): Promise<Array<{ id: number }>>
        }
    ) { }

    async execute(input: LoginFormType) {
        const { data, success: parseSuccess, error } = LoginSchema.safeParse(input);
        if (!parseSuccess) return failure(error.issues[0].message);

        try {
            const auth = await this.authRepo.findByEmail(data.email);
            if (!auth) return failure("E-mail ou senha inválidos.");
            const { partyId, email, passwordHash } = auth;

            const senhaValida = await this.hasher.compare(data.password, passwordHash);
            if (!senhaValida) return failure("E-mail ou senha inválidos.");

            await this.authRepo.updateLastLoginAt(partyId, new Date());

            // Sem vínculo de dono ativo, cai no primeiro espaço ativo (papel, depois criação do vínculo).
            const defaultContext = await this.contextRepo.findDefaultByParty(partyId);
            const contextId = defaultContext?.contextId ?? (await this.contextRepo.findActiveByParty(partyId))[0]?.id;
            if (contextId === undefined) return failure("Você não pertence a nenhum espaço ativo.");

            return success({ partyId, email, contextId });
        } catch (error) {
            console.error("[LoginUseCase] Falha crítica:", error);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}