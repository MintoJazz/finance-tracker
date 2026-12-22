"use server";

import { RequestUploadSchema, type RequestUploadInput, type RequestUploadResult } from "@/domain/storage/models/attachment.schema";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { requestUpload } from "../factory";

/** Pede a URL assinada para o envio direto ao storage e registra o anexo como pendente. */
export async function requestUploadAction(input: RequestUploadInput): Promise<Result<RequestUploadResult>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = RequestUploadSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados de upload inválidos");

    return requestUpload(session, parsed.data);
}
