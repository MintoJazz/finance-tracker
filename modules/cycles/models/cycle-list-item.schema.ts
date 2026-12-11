import { z } from "zod";
import { MovementCounterpartAccountSchema } from "@/modules/movements/models/movement-list-item.schema";
import { CycleStatusSchema } from "./cycle-primitives.schema";

/**
 * Contrato canônico da lista de ciclos (DIR-FE-022): o que um ciclo SIGNIFICA no contexto
 * exibido (recorrência, parcelamento), já resolvido no backend pelo mapper do contexto (DIR-ARQ-013).
 *
 * É semântico, não visual: não carrega texto nem cor da situação, ícone, rota ou subtítulo pronto.
 * A UI traduz `status` por um mapa fixo, porque a regra da situação é uma só (DIR-DOM-037).
 */

const civilDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data civil no formato YYYY-MM-DD");

/** Ciclo de outra conta que decide algo deste (ex.: a fatura em que uma parcela caiu). */
export const CycleRelatedSchema = z.object({
    account: MovementCounterpartAccountSchema,
    id: z.number().int().positive(),
    name: z.string().min(1),
    from: civilDate,
    to: civilDate,
    navigable: z.boolean(),
});

export const CycleListItemSchema = z.object({
    from: civilDate,
    to: civilDate,
    dueDate: civilDate.nullable(),
    /** Nome do ciclo no vocabulário do contexto ("Dezembro 2026", "Parcela 3 de 10"). */
    title: z.string().min(1),
    /** Situação já resolvida pelo contexto. */
    status: CycleStatusSchema,
    /** Valor principal, em centavos. */
    amount: z.number().int().nonnegative(),
    /** `null` quando pagamento por ciclo não se aplica ao contexto. */
    paid: z.number().int().nonnegative().nullable(),
    /** `null` quando transferência não se aplica ao contexto. */
    transferred: z.number().int().nonnegative().nullable(),
    remaining: z.number().int().nonnegative(),
    related: CycleRelatedSchema.nullable(),
});

export type CycleRelated = z.infer<typeof CycleRelatedSchema>;
export type CycleListItem = z.infer<typeof CycleListItemSchema>;
