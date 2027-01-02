import type { EmailContent } from "@/domain/auth/core/auth-emails";
import { codeEmail, existingAccountEmail } from "@/domain/auth/core/auth-emails";
import type { AuthChallenge } from "@/domain/auth/models/challenge.schema";

export type DeliverAuthEmailDeps = {
    sendMail: (mail: EmailContent & { to: string }) => Promise<boolean>;
    /** Roda depois que a resposta já foi entregue. */
    runAfterResponse: (work: () => Promise<unknown>) => void;
};

export type DeliverAuthEmail = (challenge: Pick<AuthChallenge, "purpose" | "email" | "isDecoy">, code: string) => Promise<boolean>;

/**
 * Manda o e-mail de um pedido e diz se ele saiu. Cadastro com e-mail que já tem conta recebe um aviso.
 * Na troca de senha o envio fica para depois da resposta: o tempo de espera não conta se a conta existe.
 */
export function makeDeliverAuthEmail({ sendMail, runAfterResponse }: DeliverAuthEmailDeps): DeliverAuthEmail {
    return async ({ purpose, email, isDecoy }, code) => {
        if (purpose === "SIGNUP") {
            return sendMail({ to: email, ...(isDecoy ? existingAccountEmail() : codeEmail("SIGNUP", code)) });
        }
        if (!isDecoy) runAfterResponse(() => sendMail({ to: email, ...codeEmail("PASSWORD_RESET", code) }));
        return true;
    };
}
