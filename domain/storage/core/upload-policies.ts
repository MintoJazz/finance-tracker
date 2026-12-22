import { DomainError } from "@/lib/domain-error";
import type { SpacePermission } from "@/domain/space/models/space-access.schema";
import type { Session } from "@/types/session.types";
import type { AttachmentPurpose } from "../models/attachment.schema";

export interface UploadPolicy {
  allowedMimeTypes: string[];
  maxSize: number;
  requiresContextAccess: boolean;
  /** Permissão exigida no contexto (só vale quando requiresContextAccess = true). */
  requiredPermission?: SpacePermission;
  keyPrefix: (session: Session) => string;
}

export const MIME_TO_EXTENSION: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export const UPLOAD_POLICIES: Record<AttachmentPurpose, UploadPolicy> = {
  AVATAR: {
    allowedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    maxSize: 5 * 1024 * 1024, // 5MB
    requiresContextAccess: false,
    keyPrefix: (session) => `parties/${session.partyId}/avatar`,
  },
  ENTRY_RECEIPT: {
    allowedMimeTypes: ["image/png", "image/jpeg", "image/webp", "application/pdf"],
    maxSize: 10 * 1024 * 1024, // 10MB
    requiresContextAccess: true,
    requiredPermission: "canManageBalances",
    keyPrefix: (session) => `contexts/${session.contextId}/receipts`,
  },
};

/** Confere tipo e tamanho do arquivo contra a política da finalidade. */
export function validateUploadRequest(purpose: AttachmentPurpose, mimeType: string, size: number): void {
  const policy = UPLOAD_POLICIES[purpose];
  if (!policy.allowedMimeTypes.includes(mimeType)) throw new DomainError("Tipo de arquivo não permitido");
  if (size > policy.maxSize) throw new DomainError("Tamanho do arquivo excede o limite permitido");
}

/** Chave do objeto no storage: `<prefixo da finalidade>/<id>.<extensão>`. */
export function buildAttachmentKey(
  purpose: AttachmentPurpose,
  session: Session,
  attachmentId: string,
  mimeType: string,
): string {
  return `${UPLOAD_POLICIES[purpose].keyPrefix(session)}/${attachmentId}.${MIME_TO_EXTENSION[mimeType]}`;
}
