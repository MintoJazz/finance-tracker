import type { DbClient } from "@/lib/server/db-client";
import { CategoryPrismaQueries } from "./repositories/category-prisma.queries";
import { CategoryPrismaRepository } from "./repositories/category-prisma.repository";
import { GoogleIconTranslator } from "./translation/google-icon-translator";

export const categoryQueries = new CategoryPrismaQueries();
export const categoryRepository = new CategoryPrismaRepository();
export const iconTranslator = new GoogleIconTranslator();

export const bindCategoryRepository = (client: DbClient) => new CategoryPrismaRepository(client);
