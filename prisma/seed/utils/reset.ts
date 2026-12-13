import type { SeedPrisma } from "../types";

/** Apaga todas as tabelas e reinicia os IDs. Nunca roda em produção. */
export async function resetDatabase(prisma: SeedPrisma): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Reset do banco bloqueado: NODE_ENV é 'production'.");
  }

  console.log("🧹 Limpando banco de dados e resetando IDs...");

  const tablenames = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename != '_prisma_migrations';
  `;

  if (tablenames.length === 0) return;

  const tables = tablenames.map(({ tablename }) => `"public"."${tablename}"`).join(", ");

  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE;`);
}
