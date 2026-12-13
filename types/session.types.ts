/** Sessão autenticada: quem está agindo e em qual contexto financeiro. */
export interface Session {
  partyId: number;
  contextId: number;
}
