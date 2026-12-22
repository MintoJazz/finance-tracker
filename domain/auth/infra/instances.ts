import type { DbClient } from "@/lib/server/db-client";
import { AuthPrismaQueries } from "./repositories/auth-prisma.queries";
import { AuthPrismaRepository } from "./repositories/auth-prisma.repository";
import { PartyPrismaQueries } from "./repositories/party-prisma.queries";
import { PartyPrismaRepository } from "./repositories/party-prisma.repository";

export { comparePassword, hashPassword } from "./password-hasher";

export const authQueries = new AuthPrismaQueries();
export const authRepository = new AuthPrismaRepository();
export const partyQueries = new PartyPrismaQueries();
export const partyRepository = new PartyPrismaRepository();

/** Repositórios ligados ao cliente de uma transação aberta por outro (ex.: o cadastro). */
export const bindAuthRepository = (client: DbClient) => new AuthPrismaRepository(client);
export const bindPartyRepository = (client: DbClient) => new PartyPrismaRepository(client);
