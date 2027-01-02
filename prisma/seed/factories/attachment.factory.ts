/** Anexo (`Attachment`) em qualquer estado; `CONFIRMED` exige `confirmedAt` (DIR-DB-034). */
import { AttachmentStatus } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";

export interface AttachmentInput {
  key: string;
  mimeType: string;
  size: number;
  ownerPartyId: number;
  contextId?: number | null;
  createdAt?: string;
  confirmedAt?: string;
}

export function buildAttachment(input: AttachmentInput) {
  return {
    key: input.key,
    mimeType: input.mimeType,
    size: input.size,
    ownerPartyId: input.ownerPartyId,
    contextId: input.contextId ?? null,
    status: input.confirmedAt ? AttachmentStatus.CONFIRMED : AttachmentStatus.PENDING,
    createdAt: input.createdAt ? new Date(input.createdAt) : undefined,
    confirmedAt: input.confirmedAt ? new Date(input.confirmedAt) : null,
  };
}

export async function createAttachment(prisma: SeedPrisma, input: AttachmentInput) {
  return prisma.attachment.create({ data: buildAttachment(input) });
}
