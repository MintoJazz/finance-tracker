import { civilToUtcDate } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { CardEntity, CardRef } from "../../models/card.schema";

export interface NewCard {
    contextId: number;
    name: string;
    limit: number;
    closingDay: number;
    dueDay: number;
    /** Dia civil em que o contrato começa. */
    startsOn: string;
}

export class CardPrismaRepository {
    constructor(private readonly db: DbClient = prisma) {}

    /** Conta, contrato, regra e limite numa escrita só: é o agregado do cartão. */
    create = async ({ contextId, name, limit, closingDay, dueDay, startsOn }: NewCard): Promise<CardRef> => {
        const startsAt = civilToUtcDate(startsOn);
        return this.db.balance.create({
            data: {
                contextId,
                name,
                balanceType: "CREDIT",
                agreement: {
                    create: {
                        isActive: true,
                        frequency: "MONTHLY",
                        interval: 1,
                        startsAt,
                        rules: { create: { effectiveFrom: startsAt, closingDay, dueDay } },
                        amountEntries: {
                            create: { amount: limit, effectiveAt: new Date(), reason: "Limite inicial" },
                        },
                    },
                },
            },
            select: { id: true, name: true },
        });
    };

    findByIdAndContextId = async (id: number, contextId: number): Promise<CardEntity | null> => {
        const card = await this.db.balance.findFirst({
            where: { id, contextId, balanceType: "CREDIT" },
            select: { id: true, name: true, contextId: true, removedAt: true },
        });
        if (!card) return null;

        const { removedAt, ...rest } = card;
        return { ...rest, isArchived: removedAt !== null };
    };

    /** Histórico de limite e de regras do contrato do cartão. */
    findAgreementHistory = async (id: number, contextId: number) => {
        return this.db.agreement.findFirst({
            where: { balanceId: id, balance: { contextId, balanceType: "CREDIT" } },
            select: {
                amountEntries: { orderBy: { effectiveAt: "asc" } },
                rules: { orderBy: { effectiveFrom: "desc" } },
            },
        });
    };

    rename = async (id: number, contextId: number, name: string): Promise<CardRef> => {
        return this.write(id, contextId, { name });
    };

    /** O livro de limites é de deltas; a linha passa a valer agora. */
    addLimitDelta = async (agreementId: number, amount: number): Promise<void> => {
        await this.db.agreementAmountEntry.create({
            data: { agreementId, amount, effectiveAt: new Date(), reason: "Ajuste de limite" },
        });
    };

    /** Regra que vale a partir do dia; duas trocas no mesmo dia são a mesma regra (DIR-DB-018). */
    saveRule = async (
        agreementId: number,
        effectiveDay: string,
        days: { closingDay: number; dueDay: number },
    ): Promise<void> => {
        const effectiveFrom = civilToUtcDate(effectiveDay);
        await this.db.cycleRule.upsert({
            where: { agreementId_effectiveFrom: { agreementId, effectiveFrom } },
            update: days,
            create: { agreementId, effectiveFrom, ...days },
        });
    };

    archive = async (id: number, contextId: number): Promise<CardRef> => {
        return this.write(id, contextId, { removedAt: new Date() });
    };

    restore = async (id: number, contextId: number): Promise<CardRef> => {
        return this.write(id, contextId, { removedAt: null });
    };

    private write = (id: number, contextId: number, data: { name?: string; removedAt?: Date | null }) => {
        return this.db.balance.update({
            where: { id_contextId_balanceType: { id, contextId, balanceType: "CREDIT" } },
            data,
            select: { id: true, name: true },
        });
    };
}
