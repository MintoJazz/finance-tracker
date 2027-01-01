import { SignJWT, jwtVerify } from "jose";
import type { Session } from "@/types/session.types";
import { getSessionSecret } from "./session-secret";

export const SESSION_COOKIE_NAME = "session_token";

export async function encryptToken(payload: Session): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d") // Bate com o maxAge do cookie
    .sign(getSessionSecret());
}

export async function decryptToken(token: string): Promise<Session | null> {
  const secret = getSessionSecret(); // fora do try: chave ausente é erro de configuração, não token inválido
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    if (typeof payload.partyId !== "number" || typeof payload.contextId !== "number") return null;
    return { partyId: payload.partyId, contextId: payload.contextId };
  } catch {
    return null;
  }
}
