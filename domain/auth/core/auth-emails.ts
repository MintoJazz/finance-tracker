import type { AuthCodePurpose } from "../models/challenge.schema";

export interface EmailContent {
  subject: string;
  text: string;
}

const IGNORE = "Se não foi você, ignore este e-mail: nada muda sem o código.";

/**
 * E-mail com o código. Não leva o nome digitado no cadastro: quem preenche o formulário pode usar o
 * e-mail de outra pessoa, e o nome viraria um recado livre na caixa de entrada dela.
 */
export function codeEmail(purpose: AuthCodePurpose, code: string): EmailContent {
  const isSignup = purpose === "SIGNUP";
  return {
    subject: `${code} é o seu código do FinanceTracker`,
    text: [
      isSignup ? "Use este código para criar sua conta:" : "Use este código para trocar sua senha:",
      code,
      `Ele vale por 10 minutos. Não passe para ninguém.\n${IGNORE}`,
    ].join("\n\n"),
  };
}

/** Enviado no lugar do código quando alguém tenta criar conta com um e-mail que já tem uma. */
export function existingAccountEmail(): EmailContent {
  return {
    subject: "Você já tem uma conta no FinanceTracker",
    text: [
      "Alguém tentou criar uma conta com este e-mail, mas ele já tem uma.",
      'Se foi você, volte ao app e toque em "Entrar". Se esqueceu a senha, toque em "Esqueci a senha".',
      "Se não foi você, ignore este e-mail: sua conta continua igual.",
    ].join("\n\n"),
  };
}
