import { addMonths } from "date-fns";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { civilToLocalNoon, toCivilString } from "@/lib/civil-date";

/** O que o script faz com uma parcela sem cartão. Só `REVERSE` muda algo; o resto sai na listagem. */
export type ParcelDecision =
    /** Nada lançado: já é como as novas. */
    | { kind: "ALREADY_OPEN" }
    /** Paga, paga em parte ou com outro lançamento no mês dela: o que foi lançado fica. */
    | { kind: "HAS_PAYMENT" }
    /** O lançamento não bate com o contrato: sem ele, a dívida mudaria de valor ou de data. */
    | { kind: "DIVERGES"; posted: PostedParcel; contract: PostedParcel | null }
    | { kind: "REVERSE"; entryId: number; posted: PostedParcel };

export type PostedParcel = { amount: number; date: string };
export type ParcelPlan = { number: number; count: number; decision: ParcelDecision };

const monthOf = (date: string) => date.slice(0, 7);

/** A data original da parcela no contrato: a primeira mais o número de meses, com o dia limitado ao fim do mês. */
function contractDate(startsAt: string, ref: string): string {
    const [year, month] = startsAt.split("-").map(Number);
    const months = (Number(ref.slice(0, 4)) - year) * 12 + Number(ref.slice(5, 7)) - month;
    return toCivilString(addMonths(civilToLocalNoon(startsAt), months));
}

/** Decide, parcela a parcela, quais lançamentos podem ser estornados sem mudar o que o parcelamento deve (`DEC-045`). */
export function planParcels(parcels: readonly InstallmentParcelRecord[], entries: readonly LiveEntry[], startsAt: string): ParcelPlan[] {
    const decide = (parcel: InstallmentParcelRecord): ParcelDecision => {
        const { accrualEntryId, refDate, amount, contractAmount, windowFrom, windowTo } = parcel;
        if (accrualEntryId === null) return { kind: "ALREADY_OPEN" };

        const hasOther = entries.some(({ type, competenceDate }) => type !== "ACCRUAL" && competenceDate >= windowFrom && competenceDate <= windowTo);
        if (parcel.isPaid || parcel.settledAmount > 0 || hasOther) return { kind: "HAS_PAYMENT" };

        const posted = { amount, date: refDate };
        const contract = contractAmount === null ? null : { amount: contractAmount, date: contractDate(startsAt, refDate) };
        const isOnlyOne = parcels.filter((other) => monthOf(other.refDate) === monthOf(refDate)).length === 1;
        if (!isOnlyOne || contract?.amount !== amount || contract.date !== refDate) return { kind: "DIVERGES", posted, contract };
        return { kind: "REVERSE", entryId: accrualEntryId, posted };
    };
    return parcels.map((parcel, index) => ({ number: index + 1, count: parcels.length, decision: decide(parcel) }));
}
