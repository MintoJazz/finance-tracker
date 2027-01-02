import { z } from "zod";

/** `SIGNUP` e `PASSWORD_RESET` carregam um código; `PASSWORD_RESET_GRANT` é a permissão que o código certo libera. */
export type AuthChallengePurpose = "SIGNUP" | "PASSWORD_RESET" | "PASSWORD_RESET_GRANT";
export type AuthCodePurpose = Exclude<AuthChallengePurpose, "PASSWORD_RESET_GRANT">;

/** O que o cadastro guarda até o código ser confirmado. A senha só existe como hash. */
export const PendingSignupSchema = z.object({ name: z.string().min(1), passwordHash: z.string().min(1) });
export type PendingSignup = z.infer<typeof PendingSignupSchema>;

/**
 * Pedido de confirmação em aberto. O `id` é aleatório e só o navegador que pediu o conhece.
 * `isDecoy`: o e-mail não serve para este pedido (já tem conta, ou não tem); nenhum código acerta.
 */
export interface AuthChallenge {
  id: string;
  purpose: AuthChallengePurpose;
  email: string;
  codeHash: string;
  isDecoy: boolean;
  payload: PendingSignup | null;
  createdAt: Date;
  expiresAt: Date;
}

/** O que o navegador recebe depois de pedir um código. */
export interface CodeTicket {
  challengeId: string;
  resendInSeconds: number;
}

export const ChallengeIdSchema = z.string().min(1).max(100);
export const AuthCodeSchema = z.string().trim().regex(/^\d{6}$/, "Digite os 6 números do código");

export const VerifyCodeSchema = z.object({ challengeId: ChallengeIdSchema, code: AuthCodeSchema });
export type VerifyCodeInput = z.infer<typeof VerifyCodeSchema>;

/** O que a pessoa digita no passo do código. */
export const CodeFormSchema = VerifyCodeSchema.pick({ code: true });
export type CodeFormInput = z.infer<typeof CodeFormSchema>;
