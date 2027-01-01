import { z } from "zod";
import { CycleRangeSchema } from "@/domain/cycles/models/cycle-primitives.schema";
import { CycleRefSchema } from "@/domain/cycles/models/cycle-ref.schema";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { EntityOptionSchema } from "@/types/entity.types";

/** O que o endereço traz: só qual ciclo. O valor, a conta sugerida e o restante são lidos ao abrir. */
export const PayCycleSeedSchema = z.object({ cycle: CycleRefSchema });

export const PayCycleSliceSchema = PayCycleSeedSchema.extend({
    /** O restante que a tela mostrou, em centavos: o servidor só o usa para ver se o ciclo mudou. */
    remaining: z.number().int().nonnegative(),
    /** Valor da conta, em centavos. No ciclo já lançado é o que falta, e o servidor usa o do razão. */
    total: z.number().int().positive("Informe o valor da conta."),
    /** O acordo ainda não tem categoria e o ciclo não tem lançamento: ela é escolhida ao pagar, e o servidor confere de novo. */
    needsCategory: z.boolean(),
    /** Só para a tela: o servidor não lê. */
    preview: z.object({
        agreement: EntityOptionSchema,
        /** "Parcela 3 de 10"; nulo fora do parcelamento. */
        parcel: z.string().nullable(),
        dueDate: CivilDateSchema,
        /** O período do ciclo, para oferecer só as faturas que servem; nulo no acordo avulso, em que todas servem. */
        period: CycleRangeSchema.nullable(),
        /** O previsto ou, no ciclo já lançado, o que falta: de onde o total começa. */
        expected: z.number().int().nonnegative(),
    }),
});
export type PayCycleSlice = z.infer<typeof PayCycleSliceSchema>;
