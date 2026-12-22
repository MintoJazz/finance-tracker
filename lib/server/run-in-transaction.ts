import type { Prisma } from "@/prisma/generated/prisma/client";
import type { RunInTransaction } from "@/types/transaction.types";
import { prisma } from "./prisma";

export interface TransactionOptions {
  maxWait?: number;
  timeout?: number;
}

/** O que o port precisa do cliente; permite trocar por um fake no teste. */
export interface TransactionRunner {
  $transaction: <T>(
    work: (client: Prisma.TransactionClient) => Promise<T>,
    options?: TransactionOptions,
  ) => Promise<T>;
}

/**
 * Monta o port `RunInTransaction` (DIR-APP-004). `bind` recebe o cliente da transação e devolve
 * as funções que o use case vai usar dentro dela. Um erro lançado no callback desfaz tudo.
 * `options` ajusta espera e prazo (operações com muitos lançamentos); `db` só troca o cliente em
 * teste: a factory não importa o Prisma.
 */
export function makeRunInTransaction<TTx>(
  bind: (client: Prisma.TransactionClient) => TTx,
  options?: TransactionOptions,
  db: TransactionRunner = prisma,
): RunInTransaction<TTx> {
  return (work) => db.$transaction((client) => work(bind(client)), options);
}
