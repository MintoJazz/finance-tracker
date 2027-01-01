import { civilToLocalNoon } from "@/lib/civil-date";
import { buildNewAgreement } from "./new-agreement";

export interface NewOneTimeAgreement {
    nature: "PAY" | "RECEIVE";
    name: string;
    /** Centavos, positivo; `null` enquanto não tem valor definido, e aí ele é informado ao pagar (`DEC-043`). */
    amount: number | null;
    /** Dia civil do vencimento único. */
    dueDate: string;
}

/** A conta do acordo pontual com o contrato: começa e termina no vencimento, com o valor inteiro, se houver um, nesse dia. */
export function buildOneTimeAccount({ nature, name, amount, dueDate }: NewOneTimeAgreement) {
    return {
        name: name.trim(),
        type: nature === "PAY" ? ("PAYABLE" as const) : ("RECEIVABLE" as const),
        agreement: buildNewAgreement({
            startsOn: dueDate,
            endsOn: dueDate,
            frequency: "ONCE",
            deadlines: { dueDay: Number(dueDate.slice(8)) },
            initialAmount: amount === null ? null : { amount, effectiveAt: civilToLocalNoon(dueDate), reason: "Valor inicial" },
        }),
    };
}

/** A conta do pontual na categoria: a pagar, o acordo fica devendo; a receber, fica com o direito. Nasce ao pagar; aqui, é relançada na edição (`DEC-039`). */
export function buildOneTimeAccrual({ nature, name, amount, dueDate }: NewOneTimeAgreement & { amount: number }, agreementId: number, categoryId: number) {
    const [outOf, into] = nature === "PAY" ? [agreementId, categoryId] : [categoryId, agreementId];
    return { type: "ACCRUAL" as const, outOf, into, amount, description: name, dueDate, competenceDate: dueDate };
}
