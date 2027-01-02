import { DomainError } from "@/lib/domain-error";

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export const UPLOAD_ALLOWED_MIME_TYPES = Object.keys(MIME_TO_EXTENSION);
export const UPLOAD_MAX_SIZE = 5 * 1024 * 1024; // 5MB

/** Confere formato e tamanho do arquivo; os limites valem para todo envio. */
export function validateUploadRequest(mimeType: string, size: number): void {
  if (!UPLOAD_ALLOWED_MIME_TYPES.includes(mimeType)) throw new DomainError("Tipo de arquivo não permitido");
  if (size > UPLOAD_MAX_SIZE) throw new DomainError("Tamanho do arquivo excede o limite permitido");
}

/** Chave do objeto no storage: `parties/<quem enviou>/<id>.<extensão>`. */
export function buildAttachmentKey(partyId: number, attachmentId: string, mimeType: string): string {
  return `parties/${partyId}/${attachmentId}.${MIME_TO_EXTENSION[mimeType]}`;
}
