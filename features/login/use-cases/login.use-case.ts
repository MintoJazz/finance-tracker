import { loginAttemptKeys, loginAttemptRules } from "@/domain/auth/core/attempt-rules";
import type { AttemptRule } from "@/domain/auth/models/attempt.schema";
import type { Credential } from "@/domain/auth/models/credential.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { LoginInput } from "../schemas/login.schema";

export type LoginDeps = {
    registerAttempts: (rules: AttemptRule[], now: Date) => Promise<number | null>;
    clearAttempts: (keys: string[]) => Promise<void>;
    findCredential: (email: string) => Promise<Credential | null>;
    comparePassword: (password: string, hash: string) => Promise<boolean>;
    /** Hash comparado quando o e-mail não existe, para a resposta demorar o mesmo. */
    unknownAccountHash: string;
    markLogin: (partyId: number, at: Date) => Promise<void>;
    findDefaultSpace: (partyId: number) => Promise<{ contextId: number } | null>;
    findActiveSpaces: (partyId: number) => Promise<Array<{ id: number }>>;
    now?: () => Date;
};

export type LoginData =
    | { status: "signed-in"; partyId: number; contextId: number }
    | { status: "blocked"; retryAfterSeconds: number };

const INVALID_CREDENTIALS = "E-mail ou senha inválidos.";

/** Confere a credencial e devolve quem entra e em qual espaço; quem grava a sessão é a action. */
export function makeLogin({ now = () => new Date(), ...deps }: LoginDeps) {
    return ({ ip, ...input }: LoginInput & { ip: string | null }): Promise<Result<LoginData>> =>
        runSafely<LoginData>("Login", async () => {
            const source = { email: input.email, ip };
            const at = now();

            // Conta antes de conferir: pedidos simultâneos não passam do limite.
            const retryAfterSeconds = await deps.registerAttempts(loginAttemptRules(source), at);
            if (retryAfterSeconds !== null) return success({ status: "blocked", retryAfterSeconds });

            const credential = await deps.findCredential(input.email);
            const matches = await deps.comparePassword(input.password, credential?.passwordHash ?? deps.unknownAccountHash);
            if (!credential || !matches) return failure(INVALID_CREDENTIALS);

            const { partyId } = credential;
            await deps.clearAttempts(loginAttemptKeys(source));
            await deps.markLogin(partyId, at);

            // Sem vínculo de dono ativo, cai no primeiro espaço ativo (papel, depois criação do vínculo).
            const defaultSpace = await deps.findDefaultSpace(partyId);
            const contextId = defaultSpace?.contextId ?? (await deps.findActiveSpaces(partyId))[0]?.id;
            if (contextId === undefined) return failure("Você não pertence a nenhum espaço ativo.");

            return success({ status: "signed-in", partyId, contextId });
        });
}
