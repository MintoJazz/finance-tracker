import type z from "zod";
import { CardFormSchema } from "@/domain/cards/models/card.schema";

export const CreateCardSchema = CardFormSchema;

export type CreateCardInput = z.infer<typeof CreateCardSchema>;
