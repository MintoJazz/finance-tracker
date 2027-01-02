export const CODE_MAX_ATTEMPTS = 5;
const CODE_TTL_MS = 10 * 60 * 1000;
/** Depois de vencido, o pedido fica mais uma hora para a pessoa poder pedir outro código. */
const RESEND_GRACE_MS = 60 * 60 * 1000;

export const codeExpiresAt = (now: Date): Date => new Date(now.getTime() + CODE_TTL_MS);
export const isExpired = (challenge: { expiresAt: Date }, now: Date): boolean => challenge.expiresAt <= now;
/** Pedidos vencidos antes deste instante podem ser apagados. */
export const purgeBefore = (now: Date): Date => new Date(now.getTime() - RESEND_GRACE_MS);

/** Recusa de um código errado, com quantas tentativas restam. */
export function wrongCodeMessage(attempts: number): string {
  const left = CODE_MAX_ATTEMPTS - attempts;
  if (left <= 0) return TOO_MANY_CODE_ATTEMPTS;
  return left === 1 ? "Código incorreto. Resta 1 tentativa." : `Código incorreto. Restam ${left} tentativas.`;
}

export const TOO_MANY_CODE_ATTEMPTS = "Muitas tentativas com este código. Peça outro.";
export const CODE_EXPIRED = "Este código venceu. Peça outro.";
export const REQUEST_EXPIRED = "Este pedido venceu. Comece de novo.";
