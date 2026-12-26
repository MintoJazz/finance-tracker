import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";
import { CycleListItemSchema } from "@/domain/cycles/models/cycle-list-item.schema";
import { MacroHorizonInfoSchema } from "@/domain/cycles/models/cycle-horizon.schema";

/** O que o passo pede: as faturas de um cartão num ano, contado a partir do ano atual. */
export const CardInvoicesInputSchema = z.object({
    cardId: idSchema(),
    offset: z.number().int().min(-50).max(50).default(0),
});

export type CardInvoicesInput = z.infer<typeof CardInvoicesInputSchema>;

export const CardInvoicesSchema = z.object({
    horizon: MacroHorizonInfoSchema,
    invoices: z.array(CycleListItemSchema),
});

export type CardInvoices = z.infer<typeof CardInvoicesSchema>;
