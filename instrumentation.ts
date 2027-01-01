import { getSessionSecret } from "@/lib/server/session-secret";

/** Roda uma vez, antes de o servidor atender: sem a chave da sessão, ele não sobe. */
export function register() {
  getSessionSecret();
}
