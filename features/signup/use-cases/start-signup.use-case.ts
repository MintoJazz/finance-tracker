import type { AttemptSource } from "@/domain/auth/models/attempt.schema";
import type { AuthCodePurpose, CodeTicket, PendingSignup } from "@/domain/auth/models/challenge.schema";
import type { Credential } from "@/domain/auth/models/credential.schema";
import { runSafely } from "@/lib/server/run-safely";
import type { Result } from "@/types/result.types";
import type { SignupInput } from "../schemas/signup.schema";

export type StartSignupDeps = {
    reserveCodeSend: (source: AttemptSource) => Promise<Result<void>>;
    findCredential: (email: string) => Promise<Credential | null>;
    hashPassword: (password: string) => Promise<string>;
    issueCode: (input: {
        purpose: AuthCodePurpose;
        email: string;
        isDecoy: boolean;
        payload: PendingSignup | null;
    }) => Promise<Result<CodeTicket>>;
};

/**
 * Primeiro passo do cadastro: guarda o pedido e envia o código. Nenhuma conta nasce aqui. Quando o
 * e-mail já tem conta a resposta é a mesma, e quem conta isso é o e-mail enviado ao dono dele.
 */
export function makeStartSignup(deps: StartSignupDeps) {
    return ({ ip, ...data }: SignupInput & { ip: string | null }): Promise<Result<CodeTicket>> =>
        runSafely("StartSignup", async () => {
            const reserved = await deps.reserveCodeSend({ email: data.email, ip });
            if (!reserved.success) return reserved;

            const credential = await deps.findCredential(data.email);
            // O hash roda nos dois casos, para a demora não entregar que o e-mail já tem conta.
            const passwordHash = await deps.hashPassword(data.password);

            return deps.issueCode({
                purpose: "SIGNUP",
                email: data.email,
                isDecoy: credential !== null,
                payload: { name: data.name, passwordHash },
            });
        });
}
