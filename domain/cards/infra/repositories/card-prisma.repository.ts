import { buildNewAgreement } from "@/domain/agreements/core/new-agreement";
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
        return this.db.balance.create({
            data: {
                contextId,
                name,
                balanceType: "CREDIT",
                agreement: {
                    create: buildNewAgreement({
                        startsOn,
                        frequency: "MONTHLY",
                        deadlines: { closingDay, dueDay },
                        initialAmount: { amount: limit, effectiveAt: new Date(), reason: "Limite inicial" },
                    }),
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

    rename = async (id: number, contextId: number, name: string): Promise<CardRef> => {
        return this.write(id, contextId, { name });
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
