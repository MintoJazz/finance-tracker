"use server";

import { ConfirmUploadSchema, type ConfirmUploadInput, type ConfirmUploadResult } from "@/domain/storage/models/attachment.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { confirmUpload } from "../factory";

/** Confirma que o arquivo chegou ao storage e bate com o pedido. */
export async function confirmUploadAction(input: ConfirmUploadInput): Promise<Result<ConfirmUploadResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = ConfirmUploadSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "ID de anexo inválido");

    return confirmUpload(session, parsed.data.attachmentId);
}
