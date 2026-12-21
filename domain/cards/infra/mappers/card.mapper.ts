import { toCivilString, utcDateToCivil } from "@/lib/civil-date";
import {
    Balance as PrismaBalance,
    Agreement as PrismaAgreement,
    CycleRule as PrismaCycleRule,
    AgreementAmountEntry as PrismaAgreementAmountEntry,
} from "@/prisma/generated/prisma/client";
import type { EntityOption } from "@/types/entity.types";
import { cardBalance } from "../../core/card-limit";
import type { CardDetails } from "../../models/card-details.schema";
import type { CardSummary } from "../../models/card.schema";
import { resolveEffectiveRule, sumEffectiveAmount } from "@/domain/agreements/core/agreement-ledger";

export type CardRow = PrismaBalance & {
    appearance: { icon: string | null; color: string | null } | null;
    agreement:
        | (PrismaAgreement & {
              rules: PrismaCycleRule[];
              amountEntries: PrismaAgreementAmountEntry[];
          })
        | null;
    movements: { entry: { dueDate: Date } }[];
};

export function toCardOption(raw: Pick<CardRow, "id" | "name" | "appearance">): EntityOption {
    return {
        id: raw.id,
        name: raw.name,
        icon: raw.appearance?.icon ?? null,
        color: raw.appearance?.color ?? null,
    };
}

/** @param netAmount soma dos lançamentos com sinal. */
export function toCardSummary(card: CardRow, netAmount: number): CardSummary {
    // Só o que já está em vigência hoje: ajustes futuros de limite e de prazo ainda não valem
    const today = new Date();
    // Datas do Prisma viram datas civis na fronteira (DIR-ARQ-002).
    const amounts = (card.agreement?.amountEntries ?? []).map((entry) => ({ amount: entry.amount, effectiveAt: toCivilString(entry.effectiveAt) }));
    const rules = (card.agreement?.rules ?? []).map((rule) => ({ ...rule, effectiveFrom: utcDateToCivil(rule.effectiveFrom) }));
    const limit = sumEffectiveAmount(amounts, today);
    const currentRule = resolveEffectiveRule(rules, today);

    return {
        ...toCardOption(card),
        limit,
        ...cardBalance(limit, netAmount),
        closingDay: currentRule?.closingDay ?? currentRule?.dueDay ?? 1,
        dueDay: currentRule?.dueDay ?? 10,
        lastActivityAt: card.movements[0]?.entry.dueDate ?? null,
        isArchived: card.removedAt !== null,
    };
}

export function toCardDetails(card: CardRow, netAmount: number): CardDetails {
    return {
        ...toCardSummary(card, netAmount),
        createdAt: card.agreement?.createdAt ?? card.createdAt,
    };
}
