-- AlterTable
ALTER TABLE "Attachment" DROP COLUMN "purpose";

-- DropEnum
DROP TYPE "AttachmentPurpose";
