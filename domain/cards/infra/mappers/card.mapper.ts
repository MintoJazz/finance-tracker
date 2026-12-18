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
import type { AgreementLedger } from "@/types/agreement-ledger.types";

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
export function toCardSummary(card: CardRow, netAmount: number, ledger: AgreementLedger): CardSummary {
    // Só o que já está em vigência hoje: ajustes futuros de limite e de prazo ainda não valem
    const limit = ledger.sumEffectiveAmount(card.agreement?.amountEntries ?? []);
    const currentRule = ledger.resolveEffectiveRule(card.agreement?.rules ?? []);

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

export function toCardDetails(card: CardRow, netAmount: number, ledger: AgreementLedger): CardDetails {
    return {
        ...toCardSummary(card, netAmount, ledger),
        createdAt: card.agreement?.createdAt ?? card.createdAt,
    };
}
