import type { Prisma, PrismaClient } from "@/prisma/generated/prisma/client";

/**
 * Cliente global ou cliente de uma transação já aberta. Repositórios e queries recebem um dos
 * dois no construtor (DIR-INFRA-002).
 */
export type DbClient = PrismaClient | Prisma.TransactionClient;
