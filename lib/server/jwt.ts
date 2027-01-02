import { SignJWT, jwtVerify } from "jose";
import type { Session } from "@/types/session.types";
import { getSessionSecret } from "./session-secret";

export const SESSION_COOKIE_NAME = "session_token";

/** O que vai assinado no cookie. `version` é a `Auth.sessionVersion` de quando a sessão foi aberta. */
export interface SessionToken extends Session {
  version: number;
}

export async function encryptToken(payload: SessionToken): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d") // Bate com o maxAge do cookie
    .sign(getSessionSecret());
}

export async function decryptToken(token: string): Promise<SessionToken | null> {
  const secret = getSessionSecret(); // fora do try: chave ausente é erro de configuração, não token inválido
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    const { partyId, contextId, version } = payload;
    if (typeof partyId !== "number" || typeof contextId !== "number" || typeof version !== "number") return null;
    return { partyId, contextId, version };
  } catch {
    return null;
  }
}
