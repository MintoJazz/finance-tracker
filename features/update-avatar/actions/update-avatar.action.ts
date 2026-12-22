"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { updateAvatar } from "../factory";
import { UpdateAvatarSchema, type UpdateAvatarInput } from "../schemas/update-avatar.schema";

/** Vincula um anexo de avatar já confirmado ao perfil de quem está logado. */
export async function updateAvatarAction(input: UpdateAvatarInput): Promise<Result<{ avatarUrl: string }>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = UpdateAvatarSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await updateAvatar(session, parsed.data.attachmentId);
    if (result.success) {
        // revalidate-layout: o avatar aparece na sidebar, que vive no layout privado.
        revalidatePath("/", "layout");
    }

    return result;
}
