import type z from "zod";
import { CardFormSchema } from "@/domain/cards/models/card.schema";

export const CreateCardSchema = CardFormSchema.pick({ name: true, limit: true, closingDay: true, dueDay: true });

export type CreateCardInput = z.infer<typeof CreateCardSchema>;
