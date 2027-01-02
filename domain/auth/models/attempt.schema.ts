/** Um limite: no máximo `limit` tentativas da mesma `key` a cada `windowSeconds`. */
export interface AttemptRule {
  key: string;
  limit: number;
  windowSeconds: number;
}

/** Quem está tentando. `ip` é `null` quando não dá para confiar no endereço recebido. */
export interface AttemptSource {
  email: string;
  ip: string | null;
}
