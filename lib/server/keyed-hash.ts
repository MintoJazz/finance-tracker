import { createHmac } from "node:crypto";
import { getSessionSecret } from "./session-secret";

/**
 * Hash que só o servidor consegue calcular. Serve para guardar valores fáceis de adivinhar (código de
 * 6 dígitos, e-mail): com a tabela na mão, mas sem a chave, não dá para testar as combinações.
 * `scope` separa os usos.
 */
export function keyedHash(scope: string, value: string): string {
  return createHmac("sha256", getSessionSecret()).update(`${scope}\n${value}`).digest("base64url");
}
