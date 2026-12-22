import { z } from "zod";

export const UpdateAvatarSchema = z.object({
    attachmentId: z.string().uuid("ID de anexo inválido"),
});

export type UpdateAvatarInput = z.infer<typeof UpdateAvatarSchema>;
