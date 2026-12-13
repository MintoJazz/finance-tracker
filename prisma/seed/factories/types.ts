/** Contexto financeiro em que uma factory grava, e a `Party` dona dele. */
export interface ContextScope {
  contextId: number;
  ownerPartyId: number;
}

export interface Appearance {
  icon?: string | null;
  color?: string | null;
}
