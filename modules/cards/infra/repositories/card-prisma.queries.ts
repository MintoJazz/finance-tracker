import { prisma } from "@/lib/server/prisma";
import { BaseFilter } from "@/types/filters.types";
import type { EntityOption } from "@/types/entity.types";
import { ICardQueries } from "@/modules/cards/application/interfaces/card-queries.interface";
import {
    BalanceInclude,
    BalanceOrderByWithRelationInput,
    BalanceWhereInput,
} from "@/prisma/generated/prisma/models";
import { PageRequest, Page } from "@/types/pagination.types";
import type { IBalanceAmountQueries } from "@/modules/movements/application/interfaces/balance-amount-queries.interface";
import { BalanceAmountPrismaQueries } from "@/modules/movements/infra/repositories/balance-amount-prisma.queries";
import { CardMapper, type CardRow } from "../mappers/card.mapper";
import { CardSummary } from "@/modules/cards/models/card.schema";
import { CardDetails } from "@/modules/cards/models/card-details.schema";

export class CardPrismaQueries implements ICardQueries {
    constructor(
        private readonly amountQueries: IBalanceAmountQueries = new BalanceAmountPrismaQueries()
    ) {}

    private static readonly include = {
        appearance: { select: { icon: true, color: true } },
        agreement: {
            include: {
                // Todas as regras: a vigente hoje é resolvida por data (pode haver regras futuras)
                rules: { orderBy: { effectiveFrom: "desc" } },
                amountEntries: { orderBy: { effectiveAt: "asc" } },
            },
        },
        movements: {
            take: 1,
            orderBy: { entry: { dueDate: "desc" } },
            where: { entry: { reversedBy: null, reversesEntryId: null } },
            include: { entry: { select: { dueDate: true } } },
        },
    } satisfies BalanceInclude;

    private static readonly orderBy = [
        { name: "asc" },
        { id: "asc" },
    ] satisfies BalanceOrderByWithRelationInput[];

    async listCardOptions(contextId: number): Promise<EntityOption[]> {
        const cards = await prisma.balance.findMany({
            where: { contextId, balanceType: "CREDIT", removedAt: null },
            select: {
                id: true,
                name: true,
                appearance: { select: { icon: true, color: true } },
            },
            orderBy: CardPrismaQueries.orderBy,
        });
        return cards.map((card) => CardMapper.toOption(card));
    }

    async listCardsByContextId(
        contextId: number,
        pageRequest: PageRequest,
        filter?: BaseFilter
    ): Promise<Page<CardSummary>> {
        const { search, archivedOnly } = filter ?? {};
        const where: BalanceWhereInput = {
            contextId,
            balanceType: "CREDIT",
            removedAt: archivedOnly ? { not: null } : null,
            ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
        };

        const rawPage = Number(pageRequest.page);
        const rawPageSize = Number(pageRequest.pageSize);
        const page = !Number.isNaN(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
        const pageSize = !Number.isNaN(rawPageSize) && rawPageSize > 0 ? Math.floor(rawPageSize) : 10;

        const [rows, total] = await Promise.all([
            prisma.balance.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: CardPrismaQueries.include,
                orderBy: CardPrismaQueries.orderBy,
            }),
            prisma.balance.count({ where }),
        ]);

        return {
            data: await this.hydrate(rows),
            total,
            pageIndex: page - 1,
            pageSize,
            pageCount: Math.ceil(total / pageSize),
        };
    }

    async listActiveCards(contextId: number): Promise<CardSummary[]> {
        const rows = await prisma.balance.findMany({
            where: { contextId, balanceType: "CREDIT", removedAt: null },
            include: CardPrismaQueries.include,
            orderBy: CardPrismaQueries.orderBy,
        });
        return this.hydrate(rows);
    }

    async findCardById(id: number, contextId: number): Promise<CardSummary | null> {
        const row = await this.findRow(id, contextId);
        if (!row) return null;
        const [summary] = await this.hydrate([row]);
        return summary;
    }

    async findCardDetailsById(id: number, contextId: number): Promise<CardDetails | null> {
        const row = await this.findRow(id, contextId);
        if (!row) return null;
        const amounts = await this.amountQueries.sumByBalance([row.id]);
        return CardMapper.toDetails(row, amounts.get(row.id) ?? 0);
    }

    private findRow(id: number, contextId: number): Promise<CardRow | null> {
        return prisma.balance.findFirst({
            where: { id, contextId, balanceType: "CREDIT" },
            include: CardPrismaQueries.include,
        });
    }

    /** Montagem única do resumo: lista, seletor e busca por ID devolvem o mesmo item (DIR-ARQ-015). */
    private async hydrate(rows: CardRow[]): Promise<CardSummary[]> {
        const amounts = await this.amountQueries.sumByBalance(rows.map((row) => row.id));
        return rows.map((row) => CardMapper.toSummary(row, amounts.get(row.id) ?? 0));
    }
}
