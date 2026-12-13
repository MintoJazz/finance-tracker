import { cookies } from "next/headers";
import type { Session } from "@/types/session.types";
import { decryptToken, encryptToken } from "./jwt";

export const SESSION_COOKIE_NAME = "session_token";

export async function createSession(partyId: number, contextId: number): Promise<void> {
  const cookieStore = await cookies();
  const token = await encryptToken({ partyId, contextId });

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  return decryptToken(token);
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
