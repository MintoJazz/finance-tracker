import type { Prisma } from "@/prisma/generated/prisma/client";
import {
    sumEffectiveAmount,
    type LedgerEntry,
} from "@/domain/agreements/core/agreement-ledger";
import {
    civilToLocalNoon,
    civilToUtcDate,
    toCivilString,
} from "@/lib/civil-date";
import type { AdjustInstallmentValuesTailPoint } from "@/modules/installments/application/interfaces/installment-repository.interface";
import type { InstallmentScheduleItem } from "@/domain/installments/core/installment-schedule";

export interface InstallmentWriteLeg {
    balanceId: number;
    amount: number;
    direction: "DEBIT" | "CREDIT";
}

export interface InstallmentWriteEntry {
    description: string;
    type: "ACCRUAL" | "TRANSFER";
    dueDate: Date;
    competanceDate: Date;
    movements: InstallmentWriteLeg[];
}

/** Data civil gravada às 12:00 UTC, como o ledger (não vira o dia anterior em fusos negativos). */
function entryDate(civil: string): Date {
    return new Date(`${civil}T12:00:00.000Z`);
}

/**
 * Agreement finito do parcelamento: MONTHLY, da 1ª à última parcela. O valor da parcela entra como
 * `AgreementAmountEntry` (livro de deltas): o valor base na 1ª data e, se a última parcela absorveu
 * o resto da divisão, um delta na data dela.
 */
export function buildInstallmentAgreementCreate(
    schedule: InstallmentScheduleItem[]
): Prisma.AgreementCreateWithoutBalanceInput {
    const first = schedule[0];
    const last = schedule[schedule.length - 1];
    const startsAt = civilToUtcDate(first.date);
    const base = first.amount;

    const amountEntries: { amount: number; effectiveAt: Date; reason: string }[] = [
        { amount: base, effectiveAt: civilToLocalNoon(first.date), reason: "Valor da parcela" },
    ];
    if (last.amount !== base) {
        amountEntries.push({
            amount: last.amount - base,
            effectiveAt: civilToLocalNoon(last.date),
            reason: "Ajuste da última parcela (resto da divisão)",
        });
    }

    return {
        isActive: true,
        frequency: "MONTHLY",
        interval: 1,
        startsAt,
        endsAt: civilToUtcDate(last.date),
        rules: {
            create: {
                effectiveFrom: startsAt,
                dueDay: Number(first.date.slice(8, 10)),
            },
        },
        amountEntries: { create: amountEntries },
    };
}

/**
 * Lançamentos de uma única parcela (ACCRUAL e, em fatura, TRANSFER) fechando em zero.
 */
export function buildSingleInstallmentEntries(params: {
    description: string;
    date: string;
    amount: number;
    installmentId: number;
    subcategoryId: number;
    cardId: number | null;
}): InstallmentWriteEntry[] {
    const { description, date, amount, installmentId, subcategoryId, cardId } = params;
    const timestamp = entryDate(date);
    const common = { description, dueDate: timestamp, competanceDate: timestamp };

    const entries: InstallmentWriteEntry[] = [
        {
            ...common,
            type: "ACCRUAL",
            movements: [
                { balanceId: installmentId, amount: -amount, direction: "DEBIT" },
                { balanceId: subcategoryId, amount, direction: "CREDIT" },
            ],
        },
    ];

    if (cardId != null) {
        entries.push({
            ...common,
            type: "TRANSFER",
            movements: [
                { balanceId: installmentId, amount, direction: "CREDIT" },
                { balanceId: cardId, amount: -amount, direction: "DEBIT" },
            ],
        });
    }

    return entries;
}

/**
 * Lançamentos das parcelas, na ordem de gravação. Cada parcela k tem:
 *  - `ACCRUAL`: parcelamento -v (DEBIT) / subcategoria +v (CREDIT), nos dois tipos;
 *  - `TRANSFER` (só em fatura): parcelamento +v (CREDIT) / cartão -v (DEBIT): a dívida passa ao cartão.
 * Todo Entry fecha em zero; o vínculo com o parcelamento é a perna de Movement no próprio Balance.
 */
export function buildInstallmentEntries(params: {
    name: string;
    installmentId: number;
    subcategoryId: number;
    cardId: number | null;
    schedule: InstallmentScheduleItem[];
}): InstallmentWriteEntry[] {
    const { name, installmentId, subcategoryId, cardId, schedule } = params;
    const total = schedule.length;

    return schedule.flatMap((item) =>
        buildSingleInstallmentEntries({
            description: `${name} (${item.number}/${total})`,
            date: item.date,
            amount: item.amount,
            installmentId,
            subcategoryId,
            cardId,
        })
    );
}

export interface AgreementAmountAdjustmentDelta {
    amount: number;
    effectiveAt: Date;
    reason: string;
}

/**
 * Calcula os deltas append-only em `AgreementAmountEntry` necessários para que
 * o valor vigente em cada data da cauda em aberto coincida com o novo valor da parcela,
 * compensando inclusive eventuais restos antigos em datas >= 1ª parcela em aberto.
 */
export function buildAgreementAmountAdjustmentDeltas(
    existingEntries: LedgerEntry[],
    openTailAmounts: AdjustInstallmentValuesTailPoint[]
): AgreementAmountAdjustmentDelta[] {
    if (openTailAmounts.length === 0) return [];

    const sortedTail = [...openTailAmounts].sort((a, b) =>
        a.date.localeCompare(b.date)
    );
    const firstOpenDate = sortedTail[0].date;

    const candidateDates = new Set<string>();
    for (const point of sortedTail) {
        candidateDates.add(point.date);
    }
    for (const entry of existingEntries) {
        const civil = typeof entry.effectiveAt === "string" ? entry.effectiveAt : toCivilString(entry.effectiveAt);
        if (civil >= firstOpenDate) {
            candidateDates.add(civil);
        }
    }

    const timeline = [...candidateDates].sort((a, b) => a.localeCompare(b));
    const runningEntries: LedgerEntry[] = [...existingEntries];
    const deltas: AgreementAmountAdjustmentDelta[] = [];

    for (const date of timeline) {
        let desired = sortedTail[0].amount;
        for (const point of sortedTail) {
            if (point.date <= date) {
                desired = point.amount;
            } else {
                break;
            }
        }

        const effectiveAt = civilToLocalNoon(date);
        const current = sumEffectiveAmount(runningEntries, effectiveAt);
        const delta = desired - current;

        if (delta !== 0) {
            deltas.push({
                amount: delta,
                effectiveAt,
                reason: "Ajuste de valores e parcelas",
            });
            runningEntries.push({ amount: delta, effectiveAt });
        }
    }

    return deltas;
}

const PARCEL_SUFFIX_RE = /(\s*\(\d+\/\d+\))$/;

/**
 * Reescreve a descrição de um `Entry` de parcelamento preservando o sufixo ` (k/N)`
 * quando presente. Se a descrição não começar com `oldName` nem seguir o padrão `(k/N)`,
 * mantém o texto atual para não sobrescrever descrições customizadas manualmente.
 */
export function rewriteInstallmentEntryDescription(
    currentDescription: string,
    oldName: string,
    newName: string
): string {
    const trimmedOld = oldName.trim();
    const trimmedNew = newName.trim();
    if (!trimmedNew) return currentDescription;

    if (trimmedOld && currentDescription === trimmedOld) {
        return trimmedNew;
    }

    if (trimmedOld && currentDescription.startsWith(`${trimmedOld} (`)) {
        return `${trimmedNew}${currentDescription.slice(trimmedOld.length)}`;
    }

    const suffixMatch = currentDescription.match(PARCEL_SUFFIX_RE);
    if (suffixMatch) {
        return `${trimmedNew}${suffixMatch[1]}`;
    }

    return currentDescription;
}
