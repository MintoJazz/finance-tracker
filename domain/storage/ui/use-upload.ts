"use client";

import { useCallback, useState } from "react";
import { failure, success, type Result } from "@/types/result.types";
import type { AttachmentPurpose, ConfirmUploadInput, RequestUploadInput } from "../models/attachment.schema";

/**
 * As actions entram por parâmetro: peça de `ui/` do domínio não importa action (DIR-FE-027).
 * Quem usa passa as de `features/upload-file/actions`.
 */
export interface UploadActions {
  requestUpload: (input: RequestUploadInput) => Promise<Result<{ attachmentId: string; uploadUrl: string }>>;
  confirmUpload: (input: ConfirmUploadInput) => Promise<Result<{ attachmentId: string }>>;
}

export async function uploadFile(
  { requestUpload, confirmUpload }: UploadActions,
  file: File,
  purpose: AttachmentPurpose,
): Promise<Result<{ attachmentId: string }>> {
  try {
    const contentType = file.type || "application/octet-stream";

    // 1. Pedir permissão de upload
    const requested = await requestUpload({ name: file.name, mimeType: contentType, size: file.size, purpose });
    if (!requested.success) return failure(requested.error);

    const { attachmentId, uploadUrl } = requested.data;

    // 2. Upload direto no storage via PUT
    const response = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": contentType }, body: file });
    if (!response.ok) {
      return failure(
        `Falha ao enviar arquivo para o servidor de armazenamento (${response.status} ${response.statusText})`,
      );
    }

    // 3. Confirmar upload no backend
    const confirmed = await confirmUpload({ attachmentId });
    if (!confirmed.success) return failure(confirmed.error);

    return success({ attachmentId: confirmed.data.attachmentId });
  } catch (error) {
    console.error("[uploadFile] Falha inesperada durante o upload:", error);
    return failure("Erro inesperado durante o upload. Tente novamente.");
  }
}

export function useUpload({ requestUpload, confirmUpload }: UploadActions) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    async (file: File, purpose: AttachmentPurpose): Promise<Result<{ attachmentId: string }>> => {
      setIsUploading(true);
      setError(null);

      try {
        const result = await uploadFile({ requestUpload, confirmUpload }, file, purpose);
        if (!result.success) setError(result.error);
        return result;
      } finally {
        setIsUploading(false);
      }
    },
    [requestUpload, confirmUpload],
  );

  return { upload, isUploading, error };
}
