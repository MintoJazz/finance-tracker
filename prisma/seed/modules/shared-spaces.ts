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
      await seedSharedSpacesScenario(ctx.prisma, {
        anaId: ctx.get(ANA).space.ownerPartyId,
        brunoId: others.bruno.space.ownerPartyId,
        carlaId: others.carla.space.ownerPartyId,
        diegoId: others.diego.space.ownerPartyId,
        eduardaId: others.eduarda.space.ownerPartyId,
      })
    );
  },
};
