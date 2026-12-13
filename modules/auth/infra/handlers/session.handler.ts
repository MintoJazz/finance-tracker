import { createSession, destroySession, getSession } from "@/lib/server/session";

/** Fachada legada sobre `lib/server/session`; some quando `auth` migrar. */
export class SessionHandler {
    static create = createSession;
    static getSession = getSession;
    static destroy = destroySession;
}
