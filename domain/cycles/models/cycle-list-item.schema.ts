import { z } from "zod";
import { AccountLinkSchema } from "@/types/account-link.types";
import { EntityOptionSchema } from "@/types/entity.types";
import { CycleStatusSchema } from "@/domain/cycles/models/cycle-primitives.schema";

/**
 * Contrato canônico da lista de ciclos (DIR-FE-022): o que um ciclo SIGNIFICA no contexto
 * exibido (recorrência, parcelamento), já resolvido no backend pelo mapper do contexto (DIR-ARQ-013).
 *
 * Título e subtítulo chegam prontos: só o contexto sabe como nomear o ciclo, e a UI não recebe
 * parâmetro de tela para isso. O resto é semântico, não visual: não carrega texto nem cor da
 * situação, cor do valor ou rota. A UI traduz `status` e `direction` por mapas fixos, porque a
 * regra da situação é uma só (DIR-DOM-037).
 */

const civilDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data civil no formato YYYY-MM-DD");

/** A pagar (`DEBIT`) ou a receber (`CREDIT`), na perspectiva de quem usa. */
export const CycleDirectionSchema = z.enum(["DEBIT", "CREDIT"]);

export const CycleAgreementTypeSchema = z.enum(["RECURRENCE", "INSTALLMENT", "ONE_TIME", "CARD_INVOICE"]);

/** De quem é o ciclo: o tipo e a identidade do acordo (na fatura, a do cartão; DIR-ARQ-016). */
export const CycleAgreementSchema = z.object({
    type: CycleAgreementTypeSchema,
    target: EntityOptionSchema,
});

export const CycleListItemSchema = z.object({
    from: civilDate,
    to: civilDate,
    dueDate: civilDate.nullable(),
    /** Nome do ciclo no vocabulário do contexto ("Dezembro 2026", "Parcela 3 de 10"). */
    title: z.string().min(1),
    /** Apoio do título, no vocabulário do contexto (nos perfis, o período; entre acordos, a categoria). */
    subtitle: z.string().min(1).nullable(),
    /**
     * Preenchido quando a lista mistura acordos; junto com `from`, identifica o ciclo.
     * `null` quando a página já é a do acordo (DIR-UX-013).
     */
    agreement: CycleAgreementSchema.nullable(),
    direction: CycleDirectionSchema,
    /** Situação já resolvida pelo contexto. */
    status: CycleStatusSchema,
    /** Valor principal, em centavos; `null` no ciclo sem lançamento de uma recorrência sem valor definido (`DEC-042`). */
    amount: z.number().int().nonnegative().nullable(),
    /** `null` quando pagamento por ciclo não se aplica ao contexto. */
    paid: z.number().int().nonnegative().nullable(),
    /** `null` quando transferência não se aplica ao contexto. */
    transferred: z.number().int().nonnegative().nullable(),
    remaining: z.number().int().nonnegative(),
    /** Contas que decidem algo deste ciclo (ex.: a fatura em que uma parcela caiu; DIR-ARQ-016). */
    links: z.array(AccountLinkSchema),
});

export type CycleDirection = z.infer<typeof CycleDirectionSchema>;
export type CycleAgreementType = z.infer<typeof CycleAgreementTypeSchema>;
export type CycleAgreement = z.infer<typeof CycleAgreementSchema>;
export type CycleListItem = z.infer<typeof CycleListItemSchema>;
