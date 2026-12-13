import { SystemSeedFactory } from "../core/system.factory";
import { ANA, OTHERS, SPACES } from "../keys";
import { seedSharedSpacesScenario } from "../scenarios/shared-spaces.scenario";
import type { SeedModule } from "../types";

export const sharedSpacesModule: SeedModule = {
  name: "shared-spaces",
  profiles: ["dev", "demo"],
  dependsOn: ["ana", "other-users"],
  async run(ctx) {
    const others = ctx.get(OTHERS);
    ctx.set(
      SPACES,
      await seedSharedSpacesScenario(new SystemSeedFactory(ctx.prisma, ctx.passwordHash), {
        anaId: ctx.get(ANA).party.id,
        brunoId: others.bruno.party.id,
        carlaId: others.carla.party.id,
        diegoId: others.diego.party.id,
        eduardaId: others.eduarda.party.id,
      })
    );
  },
};
