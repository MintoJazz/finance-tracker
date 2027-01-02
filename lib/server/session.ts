import { cookies } from "next/headers";
import type { Session } from "@/types/session.types";
import { decryptToken, encryptToken, SESSION_COOKIE_NAME } from "./jwt";
import { getSessionVersion } from "./session-version";

export async function createSession(partyId: number, contextId: number): Promise<void> {
  const version = await getSessionVersion(partyId);
  if (version === null) throw new Error(`Sem credencial para abrir sessão: partyId=${partyId}`);

  const cookieStore = await cookies();
  const token = await encryptToken({ partyId, contextId, version });

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** Sessão do cookie, desde que a senha não tenha sido trocada depois que ela foi aberta. */
export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const token = value ? await decryptToken(value) : null;
  if (!token || (await getSessionVersion(token.partyId)) !== token.version) return null;

  return { partyId: token.partyId, contextId: token.contextId };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
