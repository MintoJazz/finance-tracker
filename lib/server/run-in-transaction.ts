import type { Prisma } from "@/prisma/generated/prisma/client";
import type { RunInTransaction } from "@/types/transaction.types";
import { prisma } from "./prisma";

/** O que o port precisa do cliente; permite trocar por um fake no teste. */
export interface TransactionRunner {
  $transaction: <T>(work: (client: Prisma.TransactionClient) => Promise<T>) => Promise<T>;
}

/**
 * Monta o port `RunInTransaction` (DIR-APP-004). `bind` recebe o cliente da transação e devolve
 * as funções que o use case vai usar dentro dela. Um erro lançado no callback desfaz tudo.
 */
export function makeRunInTransaction<TTx>(
  bind: (client: Prisma.TransactionClient) => TTx,
  db: TransactionRunner = prisma,
): RunInTransaction<TTx> {
  return (work) => db.$transaction((client) => work(bind(client)));
}
