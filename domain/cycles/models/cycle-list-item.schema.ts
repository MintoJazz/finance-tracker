import { z } from "zod";
import { AccountLinkSchema } from "@/modules/movements/models/account-link.schema";
import { CycleStatusSchema } from "@/domain/cycles/models/cycle-primitives.schema";

/**
 * Contrato canônico da lista de ciclos (DIR-FE-022): o que um ciclo SIGNIFICA no contexto
 * exibido (recorrência, parcelamento), já resolvido no backend pelo mapper do contexto (DIR-ARQ-013).
 *
 * É semântico, não visual: não carrega texto nem cor da situação, ícone, rota ou subtítulo pronto.
 * A UI traduz `status` por um mapa fixo, porque a regra da situação é uma só (DIR-DOM-037).
 */

const civilDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data civil no formato YYYY-MM-DD");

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
    /** Contas que decidem algo deste ciclo (ex.: a fatura em que uma parcela caiu; DIR-ARQ-016). */
    links: z.array(AccountLinkSchema),
});

export type CycleListItem = z.infer<typeof CycleListItemSchema>;
