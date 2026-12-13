import type { DbClient } from "./db-client";

/**
 * Nome usado pelo legado para `DbClient`.
 *
 * Observação: o cliente de transação também expõe `$transaction`, e uma `$transaction`
 * aninhada executa na MESMA transação do banco (mesmo txid). Por isso os repositórios
 * podem chamar `this.prismaClient.$transaction(...)` normalmente: com o cliente global
 * abre uma nova transação; com o cliente de uma UoW, participa da transação dela.
 */
export type PrismaClientLike = DbClient;
