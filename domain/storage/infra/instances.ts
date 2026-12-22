import { AttachmentPrismaRepository } from "./repositories/attachment-prisma.repository";
import { S3FileStorage } from "./storage/s3-file-storage";

export const attachmentRepository = new AttachmentPrismaRepository();
export const fileStorage = new S3FileStorage();
