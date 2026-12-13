import { FriendshipStatus } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";

export function buildFriendship(
  requesterId: number,
  receiverId: number,
  status: FriendshipStatus = FriendshipStatus.ACCEPTED
) {
  return {
    requesterId,
    receiverId,
    status,
    respondedAt: status !== FriendshipStatus.PENDING ? new Date() : null,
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
