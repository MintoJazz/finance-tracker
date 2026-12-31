/** Amizades: aceitas entre quem divide espaço ou cobrança (`DIR-DOM-035`), uma pendente e uma recusada. */
import { FriendshipStatus } from "../../generated/prisma/enums";
import { createFriendship } from "../factories/friendship.factory";
import { ANA_USER, BRUNO, CARLA, DIEGO, EDUARDA } from "../keys";
import type { SeedModule } from "../types";

export const friendshipsModule: SeedModule = {
  name: "friendships",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-user", "other-users"],
  async run(ctx) {
    const ana = ctx.get(ANA_USER).ownerPartyId;
    const bruno = ctx.get(BRUNO).space.ownerPartyId;
    const carla = ctx.get(CARLA).space.ownerPartyId;
    const diego = ctx.get(DIEGO).space.ownerPartyId;
    const eduarda = ctx.get(EDUARDA).space.ownerPartyId;

    const accepted = [
      [ana, bruno],
      [ana, carla],
      [diego, ana],
      [eduarda, ana],
      [bruno, carla],
      [carla, diego],
      [carla, eduarda],
      [diego, eduarda],
    ];
    for (const [requester, receiver] of accepted) {
      await createFriendship(ctx.prisma, requester, receiver);
    }
    await createFriendship(ctx.prisma, eduarda, bruno, FriendshipStatus.PENDING);
    await createFriendship(ctx.prisma, bruno, diego, FriendshipStatus.DECLINED);
  },
};
