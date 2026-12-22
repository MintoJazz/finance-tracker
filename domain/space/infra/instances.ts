import type { DbClient } from "@/lib/server/db-client";
import { ContextMemberPrismaQueries } from "./repositories/context-member-prisma.queries";
import { SpacePrismaQueries } from "./repositories/space-prisma.queries";
import { SpacePrismaRepository } from "./repositories/space-prisma.repository";

export const contextMemberQueries = new ContextMemberPrismaQueries();
export const spaceQueries = new SpacePrismaQueries();
export const spaceRepository = new SpacePrismaRepository();

/** Repositório ligado ao cliente de uma transação aberta por outro (ex.: o cadastro de usuário). */
export const bindSpaceRepository = (client: DbClient) => new SpacePrismaRepository(client);
