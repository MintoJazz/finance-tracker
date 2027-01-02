import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { Attachment, CreatePendingAttachment } from "../../models/attachment.schema";

const attachmentSelect = {
  id: true,
  key: true,
  mimeType: true,
  size: true,
  status: true,
  ownerPartyId: true,
  contextId: true,
  createdAt: true,
  confirmedAt: true,
} as const;

export class AttachmentPrismaRepository {
  constructor(private readonly db: DbClient = prisma) {}

  createPending = async (data: CreatePendingAttachment): Promise<Attachment> => {
    return this.db.attachment.create({
      data: { ...data, status: "PENDING", contextId: data.contextId ?? null },
      select: attachmentSelect,
    });
  };

  findById = async (id: string): Promise<Attachment | null> => {
    return this.db.attachment.findUnique({ where: { id }, select: attachmentSelect });
  };

  markConfirmed = async (id: string, confirmedAt: Date = new Date()): Promise<Attachment> => {
    return this.db.attachment.update({
      where: { id },
      data: { status: "CONFIRMED", confirmedAt },
      select: attachmentSelect,
    });
  };

  delete = async (id: string): Promise<void> => {
    await this.db.attachment.delete({ where: { id } });
  };

  /** Pendentes criados até `olderThan`: candidatos à limpeza. */
  findStalePending = async (olderThan: Date): Promise<Attachment[]> => {
    return this.db.attachment.findMany({
      where: { status: "PENDING", createdAt: { lte: olderThan } },
      select: attachmentSelect,
    });
  };

  /** Confirmados até `olderThan`: viram candidatos à limpeza se ninguém os usa. */
  findConfirmedUntil = async (olderThan: Date): Promise<Attachment[]> => {
    return this.db.attachment.findMany({
      where: { status: "CONFIRMED", confirmedAt: { lte: olderThan } },
      select: attachmentSelect,
    });
  };
}
