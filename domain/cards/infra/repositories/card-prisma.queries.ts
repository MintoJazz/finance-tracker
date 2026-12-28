import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { BaseFilter } from "@/types/filters.types";
import type { EntityOption } from "@/types/entity.types";
import type { Page, PageRequest } from "@/types/pagination.types";
import type { CardDetails } from "../../models/card-details.schema";
import type { CardSummary } from "../../models/card.schema";
import { toCardDetails, toCardOption, toCardSummary, type CardRow } from "../mappers/card.mapper";

/** Soma dos lançamentos por conta, com sinal. É de `movements`; a factory liga (DIR-ARQ-024). */
export type SumByBalance = (balanceIds: number[]) => Promise<Map<number, number>>;

const include = {
    appearance: { select: { icon: true, color: true } },
    agreement: {
        include: {
            // Todas as regras: a vigente hoje é resolvida por data (pode haver regras futuras)
            rules: { orderBy: { effectiveFrom: "desc" as const } },
            amountEntries: { orderBy: { effectiveAt: "asc" as const } },
        },
    },
    movements: {
        take: 1,
        orderBy: { entry: { dueDate: "desc" as const } },
        where: { entry: { reversedBy: null, reversesEntryId: null } },
        include: { entry: { select: { dueDate: true } } },
    },
};

const orderBy = [{ name: "asc" as const }, { id: "asc" as const }];

export class CardPrismaQueries {
    constructor(
        private readonly sumByBalance: SumByBalance,
        private readonly db: DbClient = prisma,
    ) {}

    /** Identidade dos cartões ativos, para seletores que não mostram limite (DIR-ARQ-015). */
    listCardOptions = async (contextId: number): Promise<EntityOption[]> => {
        const cards = await this.db.balance.findMany({
            where: { contextId, balanceType: "CREDIT", removedAt: null },
            select: { id: true, name: true, appearance: { select: { icon: true, color: true } } },
            orderBy,
        });
        return cards.map(toCardOption);
    };

    listCardsByContextId = async (
        contextId: number,
        pageRequest: PageRequest,
        filter?: BaseFilter,
    ): Promise<Page<CardSummary>> => {
        const { search, archivedOnly } = filter ?? {};
        const unfiltered = {
            contextId,
            balanceType: "CREDIT" as const,
            removedAt: archivedOnly ? { not: null } : null,
        };
        const where = {
            ...unfiltered,
            ...(search ? { name: { contains: search, mode: "insensitive" as const } } : {}),
        };
        const page = Math.max(1, Math.floor(pageRequest.page) || 1);
        const pageSize = Math.max(1, Math.floor(pageRequest.pageSize) || 10);

        const [rows, total, unfilteredTotal] = await Promise.all([
            this.db.balance.findMany({ where, include, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
            this.db.balance.count({ where }),
            this.db.balance.count({ where: unfiltered }),
        ]);

        return {
            data: await this.hydrate(rows),
            total,
            unfilteredTotal,
            pageIndex: page - 1,
            pageSize,
            pageCount: Math.ceil(total / pageSize),
        };
    };

    /** Todos os cartões ativos, sem paginação, para seletores que mostram limite. */
    listActiveCards = async (contextId: number): Promise<CardSummary[]> => {
        const rows = await this.db.balance.findMany({
            where: { contextId, balanceType: "CREDIT", removedAt: null },
            include,
            orderBy,
        });
        return this.hydrate(rows);
    };

    /** Inclui arquivados, com `isArchived` (DIR-ARQ-010). */
    findCardById = async (id: number, contextId: number): Promise<CardSummary | null> => {
        const row = await this.findRow(id, contextId);
        if (!row) return null;
        const [summary] = await this.hydrate([row]);
        return summary;
    };

    findCardDetailsById = async (id: number, contextId: number): Promise<CardDetails | null> => {
        const row = await this.findRow(id, contextId);
        if (!row) return null;
        const amounts = await this.sumByBalance([row.id]);
        return toCardDetails(row, amounts.get(row.id) ?? 0);
    };

    private findRow = (id: number, contextId: number): Promise<CardRow | null> => {
        return this.db.balance.findFirst({ where: { id, contextId, balanceType: "CREDIT" }, include });
    };

    /** Montagem única do resumo: lista, seletor e busca por ID devolvem o mesmo item (DIR-ARQ-015). */
    private hydrate = async (rows: CardRow[]): Promise<CardSummary[]> => {
        const amounts = await this.sumByBalance(rows.map((row) => row.id));
        return rows.map((row) => toCardSummary(row, amounts.get(row.id) ?? 0));
    };
}
