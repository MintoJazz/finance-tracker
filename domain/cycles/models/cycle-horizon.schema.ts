import { z } from "zod";

/** Bloco de tempo exibido pela lista de ciclos e para onde dá para navegar a partir dele (DIR-ARQ-001). */
export const MacroHorizonInfoSchema = z.object({
    label: z.string(), // ex: "2026", "2020 – 2029", "01/01/2026 – 31/12/2026"
    offset: z.number().int(),
    canPrev: z.boolean(),
    canNext: z.boolean(),
    prevOffset: z.number().int(),
    nextOffset: z.number().int(),
    from: z.string().optional(),
    to: z.string().optional(),
    isCustom: z.boolean().optional(),
    hasPagination: z.boolean().optional(),
});

export type MacroHorizonInfo = z.infer<typeof MacroHorizonInfoSchema>;
