import { parseArgs } from "node:util";
import { prisma } from "@/lib/prisma";
import { resolveModules } from "./registry";
import { createSeedContext, SEED_PROFILES, type SeedProfile } from "./types";
import { hasSeedData } from "./utils/database";
import { DEFAULT_PASSWORD, hashPassword } from "./utils/password";
import { resetDatabase } from "./utils/reset";

function parseCli(args: string[]) {
  const { values } = parseArgs({
    args,
    options: {
      profile: { type: "string", default: "dev" },
      only: { type: "string" },
      reset: { type: "boolean", default: false },
    },
  });

  const profile = values.profile as SeedProfile;
  if (!SEED_PROFILES.includes(profile)) {
    throw new Error(`Perfil inválido: "${values.profile}". Use ${SEED_PROFILES.join(", ")}.`);
  }

  const only = values.only
    ?.split(",")
    .map((name) => name.trim())
    .filter(Boolean);

  return { profile, only, reset: values.reset };
}

async function main() {
  const { profile, only, reset } = parseCli(process.argv.slice(2));
  const modules = resolveModules({ profile, only });

  if (reset) {
    console.log("🧹 Limpando banco de dados e resetando IDs...");
    await resetDatabase(prisma);
  } else if (
    modules.some((seedModule) => !seedModule.profiles.includes("base")) &&
    (await hasSeedData(prisma))
  ) {
    // Só módulos `base` são idempotentes; repetir os demais duplicaria os dados.
    throw new Error(
      "O banco já tem dados. Rode com --reset para apagá-los e semear de novo (npm run db:seed:reset)."
    );
  }

  if (modules.length === 0) {
    console.log(`Nenhum módulo de seed no perfil "${profile}".`);
    return;
  }

  const ctx = createSeedContext(prisma, await hashPassword());
  for (const seedModule of modules) {
    await seedModule.run(ctx);
  }

  console.log(`\n✅ Seed concluída com sucesso! Senha padrão: ${DEFAULT_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error("❌ Erro na execução da seed:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
