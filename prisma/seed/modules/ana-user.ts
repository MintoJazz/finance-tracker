import { createUser } from "../factories/user.factory";
import { ANA_USER } from "../keys";
import { USERS } from "../presets/users.preset";
import type { SeedModule } from "../types";

export const anaUserModule: SeedModule = {
  name: "ana-user",
  profiles: ["dev", "demo"],
  async run(ctx) {
    console.log(
      "🚀 Populando cenário da Ana (Carteiras, Árvore de Subcategorias 2 Níveis, Contratos, Ciclos e Transações)..."
    );
    ctx.set(ANA_USER, await createUser(ctx.prisma, ctx.passwordHash, USERS.ana));
  },
};
