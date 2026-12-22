import { FriendshipDirection, FriendshipStatus } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";

/** Uma amizade tem duas arestas: quem solicitou (OUTGOING) e quem recebeu (INCOMING) (`DIR-DB-033`). */
export function buildFriendship(
  requesterId: number,
  receiverId: number,
  status: FriendshipStatus = FriendshipStatus.ACCEPTED
) {
  return {
    status,
    edges: {
      create: [
        { partyId: requesterId, direction: FriendshipDirection.OUTGOING, isBlocked: false },
        { partyId: receiverId, direction: FriendshipDirection.INCOMING, isBlocked: false },
      ],
    },
  };
}

export function createFriendship(
  prisma: SeedPrisma,
  requesterId: number,
  receiverId: number,
  status?: FriendshipStatus
) {
  return prisma.friendship.create({ data: buildFriendship(requesterId, receiverId, status) });
}
