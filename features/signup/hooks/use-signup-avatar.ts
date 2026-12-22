"use client";

import { useState } from "react";
import { toast } from "@/components/ui/toast";
import { useUpload } from "@/domain/storage/ui/use-upload";
import { confirmUploadAction } from "@/features/upload-file/actions/confirm-upload.action";
import { requestUploadAction } from "@/features/upload-file/actions/request-upload.action";
import { updateAvatarAction } from "@/features/update-avatar/actions/update-avatar.action";
import type { AvatarSlice } from "@/features/signup/blocks/avatar-step/types";

/** Envia a foto ao storage e a vincula ao perfil; ao terminar (ou pular), chama `onFinish`. */
export function useSignupAvatar(onFinish: () => void): AvatarSlice {
    const { upload, isUploading } = useUpload({
        requestUpload: requestUploadAction,
        confirmUpload: confirmUploadAction,
    });
    const [isLinking, setIsLinking] = useState(false);

    const onSave = async (file: File) => {
        setIsLinking(true);
        try {
            // 1. Upload direto para o storage via URL assinada, com confirmação
            const uploaded = await upload(file, "AVATAR");
            if (!uploaded.success) {
                toast.add({ type: "error", title: "Falha ao enviar foto", description: uploaded.error, priority: "high" });
                return;
            }

            // 2. Vincula o anexo confirmado ao perfil
            const linked = await updateAvatarAction({ attachmentId: uploaded.data.attachmentId });
            if (!linked.success) {
                toast.add({ type: "error", title: "Falha ao atualizar foto", description: linked.error, priority: "high" });
                return;
            }

            toast.add({ type: "success", title: "Foto atualizada com sucesso!", description: "Seu perfil foi configurado." });
            onFinish();
        } catch (error) {
            console.error("[useSignupAvatar] Erro ao salvar avatar:", error);
            toast.add({
                type: "error",
                title: "Erro inesperado",
                description: "Não foi possível salvar a foto. Tente novamente.",
                priority: "high",
            });
        } finally {
            setIsLinking(false);
        }
    };

    return { isSaving: isUploading || isLinking, onSave, onSkip: onFinish };
}
