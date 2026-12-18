import type z from "zod";
import { CardFormSchema } from "@/domain/cards/models/card.schema";
import { idSchema } from "@/lib/schemas/id.schema";

export const UpdateCardFormSchema = CardFormSchema.pick({ name: true, limit: true, closingDay: true, dueDay: true });

export type UpdateCardFormValues = z.infer<typeof UpdateCardFormSchema>;

export const UpdateCardSchema = UpdateCardFormSchema.extend({
  id: idSchema("ID do cartão inválido"),
});

export type UpdateCardInput = z.infer<typeof UpdateCardSchema>;
