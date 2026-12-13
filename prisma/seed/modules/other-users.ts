import { OTHERS } from "../keys";
import { seedOtherUsersScenario } from "../scenarios/others.scenario";
import type { SeedModule } from "../types";

export const otherUsersModule: SeedModule = {
  name: "other-users",
  profiles: ["dev", "demo"],
  async run(ctx) {
    ctx.set(OTHERS, await seedOtherUsersScenario(ctx.prisma, ctx.passwordHash));
  },
};
