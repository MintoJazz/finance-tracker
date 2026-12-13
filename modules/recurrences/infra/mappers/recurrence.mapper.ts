import { format } from "date-fns";
import {
    Agreement as PrismaAgreement,
    AgreementAmountEntry as PrismaAgreementAmountEntry,
    Balance as PrismaBalance,
    BalanceAppearance as PrismaBalanceAppearance,
    CycleRule as PrismaCycleRule,
} from "@/prisma/generated/prisma/client";
import {
    getRecurrenceStatus,
    type RecurrenceDirection,
    type RecurrenceFrequency,
    type RecurrenceSummary,
} from "@/modules/recurrences/models/schemas/recurrence-item.schema";
import type { SubcategoryOption } from "@/modules/categories/models/category.schema";
import { CategoryMapper } from "@/modules/categories/infra/mappers/category.mapper";
import {
    resolveDisplayAmount,
    resolveEffectiveRule,
} from "@/modules/agreements/application/services/agreement-ledger";
import { RecurrenceScheduleCalculator } from "@/modules/recurrences/application/services/recurrence-schedule.calculator";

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
    }) | null;
};

export class RecurrenceMapper {
    static toSummary(
        balance: PrismaRecurrenceRecord,
        isOverdue: boolean,
        today: Date = new Date()
    ): RecurrenceSummary {
        const agreement = balance.agreement;
        if (!agreement) {
            throw new Error(
                `[RecurrenceMapper] Balance id=${balance.id} não possui Agreement acoplado.`
            );
        }

        const activeRule = resolveEffectiveRule(
            agreement.rules,
            today
        );
        const currentAmount = resolveDisplayAmount(
            agreement.amountEntries,
            today
        );
        const isActive = RecurrenceScheduleCalculator.resolveIsActive({
            removedAt: balance.removedAt,
            isActive: agreement.isActive,
            startsAt: agreement.startsAt,
            endsAt: agreement.endsAt,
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
                  startsAt: agreement.startsAt,
                  endsAt: agreement.endsAt,
                  today,
              })
            : null;

        const direction: RecurrenceDirection =
            balance.balanceType === "RECEIVABLE" ? "CREDIT" : "DEBIT";

        const category = RecurrenceMapper.toCategory(balance.parent);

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
            currentAmount,
            nextDueDate,
            isActive,
            isOverdue,
            isArchived: balance.removedAt !== null,
            status: getRecurrenceStatus({ isActive, isOverdue }),
            category,
            // Aparência efetiva: a própria ou a da categoria (DIR-ARQ-015)
            icon: balance.appearance?.icon ?? category?.icon ?? null,
            color: balance.appearance?.color ?? category?.color ?? null,
            startsAt: agreement.startsAt
                ? format(agreement.startsAt, "yyyy-MM-dd")
                : undefined,
            endsAt: agreement.endsAt
                ? format(agreement.endsAt, "yyyy-MM-dd")
                : null,
        };
    }

    /** Recorrência é classificada numa subcategoria (DIR-DOM-007); fora disso, fica sem categoria. */
    private static toCategory(
        parent: PrismaRecurrenceRecord["parent"]
    ): SubcategoryOption | null {
        if (parent?.balanceType !== "CATEGORY" || parent.parentId === null) {
            return null;
        }
        return CategoryMapper.toSubcategoryOption({
            ...parent,
            parentId: parent.parentId,
        });
    }
}
