import {
    Balance as PrismaBalance,
    Agreement as PrismaAgreement,
    CycleRule as PrismaCycleRule,
    AgreementAmountEntry as PrismaAgreementAmountEntry,
} from "@/prisma/generated/prisma/client";
import type { EntityOption } from "@/types/entity.types";
import { CardSummary } from "@/modules/cards/models/card.schema";
import { CardDetails } from "@/modules/cards/models/card-details.schema";
import {
    resolveEffectiveRule,
    sumEffectiveAmount,
} from "@/modules/agreements/application/services/agreement-ledger";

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

export class CardMapper {
    static toOption(raw: Pick<CardRow, "id" | "name" | "appearance">): EntityOption {
        return {
            id: raw.id,
            name: raw.name,
            icon: raw.appearance?.icon ?? null,
            color: raw.appearance?.color ?? null,
        };
    }

    /** @param netAmount soma dos lançamentos com sinal: compra é negativa, pagamento é positivo. */
    static toSummary(card: CardRow, netAmount: number): CardSummary {
        // Limite usado é a dívida líquida; saldo a favor não aumenta o limite
        const usedLimit = Math.max(0, -netAmount);
        // Só o que já está em vigência hoje: ajustes futuros de limite e de prazo ainda não valem
        const limit = sumEffectiveAmount(card.agreement?.amountEntries ?? []);
        const currentRule = resolveEffectiveRule(card.agreement?.rules ?? []);

        return {
            ...CardMapper.toOption(card),
            limit,
            usedLimit,
            availableLimit: Math.max(0, limit - usedLimit),
            closingDay: currentRule?.closingDay ?? currentRule?.dueDay ?? 1,
            dueDay: currentRule?.dueDay ?? 10,
            lastActivityAt: card.movements[0]?.entry.dueDate ?? null,
            isArchived: card.removedAt !== null,
        };
    }

    static toDetails(card: CardRow, netAmount: number): CardDetails {
        return {
            ...CardMapper.toSummary(card, netAmount),
            createdAt: card.agreement?.createdAt ?? card.createdAt,
        };
    }
}
