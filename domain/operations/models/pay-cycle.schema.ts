import { z } from "zod";
import { CycleRefSchema } from "@/domain/cycles/models/cycle-ref.schema";

/** O que o endereço traz: só qual ciclo. O valor, a conta sugerida e o restante são lidos ao abrir. */
export const PayCycleSeedSchema = z.object({ cycle: CycleRefSchema });

export const PayCycleSliceSchema = PayCycleSeedSchema.extend({
    /** O restante que a tela mostrou, em centavos: o servidor só o usa para ver se o ciclo mudou. */
    remaining: z.number().int().nonnegative(),
});
export type PayCycleSlice = z.infer<typeof PayCycleSliceSchema>;
