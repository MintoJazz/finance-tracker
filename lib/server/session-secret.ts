const MIN_LENGTH = 32;

/** Chave padrão de versões antigas: está no histórico público do repositório e nunca pode assinar sessão. */
const LEAKED_SECRET = "chave-secreta-temporaria-para-desenvolvimento-local";

/**
 * Chave que assina a sessão. Não existe valor padrão, nem em desenvolvimento: quem conhece a chave
 * entra na conta de qualquer pessoa, e o servidor local também pode estar aberto por um túnel.
 */
export function getSessionSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_LENGTH || secret === LEAKED_SECRET) {
    throw new Error(
      `JWT_SECRET ausente ou fraca: defina no ambiente um valor aleatório com pelo menos ${MIN_LENGTH} caracteres (ex.: openssl rand -base64 48).`,
    );
  }
  return new TextEncoder().encode(secret);
}
