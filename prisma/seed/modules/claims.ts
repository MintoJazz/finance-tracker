import { SystemSeedFactory } from "../core/system.factory";
import { ANA, OTHERS, SPACES } from "../keys";
import { seedClaimsScenario } from "../scenarios/claims.scenario";
import type { SeedModule } from "../types";

export const claimsModule: SeedModule = {
  name: "claims",
  profiles: ["dev", "demo"],
  dependsOn: ["ana", "other-users", "shared-spaces"],
  async run(ctx) {
    console.log("🌳 Semeando árvores de cobrança e rateios inter-contextos (claims)...");
    await seedClaimsScenario(new SystemSeedFactory(ctx.prisma, ctx.passwordHash), {
      ana: ctx.get(ANA),
      others: ctx.get(OTHERS),
      sharedSpaces: ctx.get(SPACES),
    });
  },
};
