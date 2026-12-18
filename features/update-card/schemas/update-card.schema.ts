import type z from "zod";
import { CardFormSchema } from "@/domain/cards/models/card.schema";
import { idSchema } from "@/lib/schemas/id.schema";

export const UpdateCardSchema = CardFormSchema.extend({
    id: idSchema("ID do cartão inválido"),
});

export type UpdateCardInput = z.infer<typeof UpdateCardSchema>;
