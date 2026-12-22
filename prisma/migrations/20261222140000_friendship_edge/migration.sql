-- Reestrutura Friendship (sem conversão de dados: o banco era só de teste, BUG-003).
-- Remove as colunas antigas (requesterId, receiverId, requestedAt, respondedAt, removedAt) e o status BLOCKED.

-- CreateEnum
CREATE TYPE "FriendshipDirection" AS ENUM ('OUTGOING', 'INCOMING');

-- AlterEnum
BEGIN;
CREATE TYPE "FriendshipStatus_new" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');
ALTER TABLE "public"."Friendship" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Friendship" ALTER COLUMN "status" TYPE "FriendshipStatus_new" USING ("status"::text::"FriendshipStatus_new");
ALTER TYPE "FriendshipStatus" RENAME TO "FriendshipStatus_old";
ALTER TYPE "FriendshipStatus_new" RENAME TO "FriendshipStatus";
DROP TYPE "public"."FriendshipStatus_old";
ALTER TABLE "Friendship" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- DropForeignKey
ALTER TABLE "Friendship" DROP CONSTRAINT "Friendship_receiverId_fkey";

-- DropForeignKey
ALTER TABLE "Friendship" DROP CONSTRAINT "Friendship_requesterId_fkey";

-- AlterTable
ALTER TABLE "Friendship" DROP CONSTRAINT "Friendship_pkey",
DROP COLUMN "receiverId",
DROP COLUMN "removedAt",
DROP COLUMN "requestedAt",
DROP COLUMN "requesterId",
DROP COLUMN "respondedAt",
ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "Friendship_pkey" PRIMARY KEY ("id");

-- CreateTable
CREATE TABLE "FriendshipEdge" (
    "id" SERIAL NOT NULL,
    "friendshipId" INTEGER NOT NULL,
    "partyId" INTEGER NOT NULL,
    "isBlocked" BOOLEAN NOT NULL,
    "direction" "FriendshipDirection" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FriendshipEdge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FriendshipEdge_partyId_idx" ON "FriendshipEdge"("partyId");

-- CreateIndex
CREATE UNIQUE INDEX "FriendshipEdge_friendshipId_partyId_key" ON "FriendshipEdge"("friendshipId", "partyId");

-- AddForeignKey
ALTER TABLE "FriendshipEdge" ADD CONSTRAINT "FriendshipEdge_friendshipId_fkey" FOREIGN KEY ("friendshipId") REFERENCES "Friendship"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FriendshipEdge" ADD CONSTRAINT "FriendshipEdge_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "Party"("id") ON DELETE CASCADE ON UPDATE CASCADE;

