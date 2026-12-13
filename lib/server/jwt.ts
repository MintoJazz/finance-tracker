import { SignJWT, jwtVerify } from "jose";
import type { Session } from "@/types/session.types";

export const SESSION_COOKIE_NAME = "session_token";

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || "chave-secreta-temporaria-para-desenvolvimento-local",
);

export async function encryptToken(payload: Session): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d") // Bate com o maxAge do cookie
    .sign(SECRET_KEY);
}

export async function decryptToken(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    if (typeof payload.partyId !== "number" || typeof payload.contextId !== "number") return null;
    return { partyId: payload.partyId, contextId: payload.contextId };
  } catch {
    return null;
  }
}
