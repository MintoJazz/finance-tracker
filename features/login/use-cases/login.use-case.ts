import type { Credential } from "@/domain/auth/models/credential.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { LoginInput } from "../schemas/login.schema";

export type LoginDeps = {
    findCredential: (email: string) => Promise<Credential | null>;
    comparePassword: (password: string, hash: string) => Promise<boolean>;
    markLogin: (partyId: number, at: Date) => Promise<void>;
    findDefaultSpace: (partyId: number) => Promise<{ contextId: number } | null>;
    findActiveSpaces: (partyId: number) => Promise<Array<{ id: number }>>;
};

export type LoginData = { partyId: number; email: string; contextId: number };

const INVALID_CREDENTIALS = "E-mail ou senha inválidos.";

/** Confere a credencial e devolve quem entra e em qual espaço; quem grava a sessão é a action. */
export function makeLogin(deps: LoginDeps) {
    return (input: LoginInput): Promise<Result<LoginData>> =>
        runSafely("Login", async () => {
            const credential = await deps.findCredential(input.email);
            if (!credential) return failure(INVALID_CREDENTIALS);

            const { partyId, email, passwordHash } = credential;
            if (!(await deps.comparePassword(input.password, passwordHash))) return failure(INVALID_CREDENTIALS);

            await deps.markLogin(partyId, new Date());

            // Sem vínculo de dono ativo, cai no primeiro espaço ativo (papel, depois criação do vínculo).
            const defaultSpace = await deps.findDefaultSpace(partyId);
            const contextId = defaultSpace?.contextId ?? (await deps.findActiveSpaces(partyId))[0]?.id;
            if (contextId === undefined) return failure("Você não pertence a nenhum espaço ativo.");

            return success({ partyId, email, contextId });
        });
}
