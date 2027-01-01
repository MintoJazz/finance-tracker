import { civilToLocalMidnight, utcDateToCivil, toCivilString } from "@/lib/civil-date";
import {
    Agreement as PrismaAgreement,
    AgreementAmountEntry as PrismaAgreementAmountEntry,
    Balance as PrismaBalance,
    BalanceAppearance as PrismaBalanceAppearance,
    CycleRule as PrismaCycleRule,
    SettlementRule as PrismaSettlementRule,
} from "@/prisma/generated/prisma/client";
import {
    type RecurrenceDirection,
    type RecurrenceFrequency,
    type RecurrenceSummary,
} from "@/domain/recurrences/models/recurrence.schema";
import { getRecurrenceStatus } from "@/domain/recurrences/core/recurrence-status";
import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import {
    resolveDisplayAmount,
    resolveEffectiveRule,
    sumEffectiveAmount,
    toDefinedAmount,
} from "@/domain/agreements/core/agreement-ledger";
import { toPaymentMethod } from "@/domain/agreements/core/payment-method";
import { RecurrenceScheduleCalculator } from "@/domain/recurrences/core/recurrence-schedule";

export type PrismaRecurrenceRecord = PrismaBalance & {
    appearance: PrismaBalanceAppearance | null;
    parent: (PrismaBalance & {
        appearance: PrismaBalanceAppearance | null;
        parent?: (PrismaBalance & {
            appearance: PrismaBalanceAppearance | null;
        }) | null;
    }) | null;
    agreement: (PrismaAgreement & {
        rules: PrismaCycleRule[];
        amountEntries: PrismaAgreementAmountEntry[];
        settlementRules: (PrismaSettlementRule & {
            destination: PrismaBalance & { appearance: PrismaBalanceAppearance | null };
        })[];
    }) | null;
};

/** Monta a referência à subcategoria; é de `categories`, ligada na factory. */
export type ToSubcategoryOption = (raw: PrismaBalance & {
    parentId: number;
    appearance: PrismaBalanceAppearance | null;
    parent?: (PrismaBalance & { appearance: PrismaBalanceAppearance | null }) | null;
}) => SubcategoryOption;

export class RecurrenceMapper {
    static toSummary(
        balance: PrismaRecurrenceRecord,
        isOverdue: boolean,
        today: Date,
        toSubcategoryOption: ToSubcategoryOption
    ): RecurrenceSummary {
        const agreement = balance.agreement;
        if (!agreement) {
            throw new Error(
                `[RecurrenceMapper] Balance id=${balance.id} não possui Agreement acoplado.`
            );
        }

        const activeRule = resolveEffectiveRule(
            agreement.rules.map((rule) => ({ ...rule, effectiveFrom: utcDateToCivil(rule.effectiveFrom) })),
            today
        );
        // Colunas `date` chegam como meia-noite UTC: convertidas pelo dia civil (DIR-ARQ-002).
        const startsAt = utcDateToCivil(agreement.startsAt);
        const endsAt = agreement.endsAt ? utcDateToCivil(agreement.endsAt) : null;
        const amountEntries = agreement.amountEntries.map((entry) => ({ amount: entry.amount, effectiveAt: toCivilString(entry.effectiveAt) }));
        // Já começada e sem valor vigente: um valor agendado para depois ainda não é o dela.
        const hasStarted = startsAt <= toCivilString(today);
        const displayAmount = hasStarted ? sumEffectiveAmount(amountEntries, today) : resolveDisplayAmount(amountEntries, today);
        const startsAtDay = civilToLocalMidnight(startsAt);
        const endsAtDay = endsAt ? civilToLocalMidnight(endsAt) : null;
        const isActive = RecurrenceScheduleCalculator.resolveIsActive({
            removedAt: balance.removedAt,
            isActive: agreement.isActive,
            startsAt: startsAtDay,
            endsAt: endsAtDay,
            today,
        });

        const rawFrequency = agreement.frequency;
        const frequency: RecurrenceFrequency =
            rawFrequency === "WEEKLY" ||
            rawFrequency === "MONTHLY" ||
            rawFrequency === "YEARLY"
                ? rawFrequency
                : "MONTHLY";

        const nextDueDate = isActive
            ? RecurrenceScheduleCalculator.calculateNextDueDate({
                  frequency,
                  interval: agreement.interval,
                  dueDay: activeRule?.dueDay ?? 1,
                  dueMonth: activeRule?.dueMonth,
                  startsAt: startsAtDay,
                  endsAt: endsAtDay,
                  today,
              })
            : null;

        const direction: RecurrenceDirection =
            balance.balanceType === "RECEIVABLE" ? "CREDIT" : "DEBIT";

        const category = RecurrenceMapper.toCategory(balance.parent, toSubcategoryOption);

        return {
            id: balance.id,
            name: balance.name,
            direction,
            frequency,
            interval: agreement.interval,
            dueDay: activeRule?.dueDay ?? 1,
            dueMonth: activeRule?.dueMonth ?? null,
            closingDay: activeRule?.closingDay ?? null,
            closingMonth: activeRule?.closingMonth ?? null,
            currentAmount: toDefinedAmount(displayAmount),
            nextDueDate,
            isActive,
            isOverdue,
            isArchived: balance.removedAt !== null,
            status: getRecurrenceStatus({ isActive, isOverdue }),
            category,
            paymentMethod: toPaymentMethod(balance.contextId, agreement.settlementRules[0]?.destination),
            // Aparência efetiva: a própria ou a da categoria (DIR-ARQ-015)
            icon: balance.appearance?.icon ?? category?.icon ?? null,
            color: balance.appearance?.color ?? category?.color ?? null,
            startsAt,
            endsAt,
        };
    }

    /** Recorrência é classificada numa subcategoria (DIR-DOM-007); fora disso, fica sem categoria. */
    private static toCategory(
        parent: PrismaRecurrenceRecord["parent"],
        toSubcategoryOption: ToSubcategoryOption
    ): SubcategoryOption | null {
        if (parent?.balanceType !== "CATEGORY" || parent.parentId === null) {
            return null;
        }
        return toSubcategoryOption({
            ...parent,
            parentId: parent.parentId,
        });
    }
}
