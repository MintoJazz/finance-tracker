import { SystemSeedFactory } from "../core/system.factory";
import { ANA } from "../keys";
import { seedAnaScenario } from "../scenarios/ana.scenario";
import type { SeedModule } from "../types";

export const anaModule: SeedModule = {
  name: "ana",
  profiles: ["dev", "demo"],
  async run(ctx) {
    ctx.set(ANA, await seedAnaScenario(new SystemSeedFactory(ctx.prisma, ctx.passwordHash)));
  },
};
