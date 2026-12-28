import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { BaseFilter } from "@/types/filters.types";
import type { Page, PageRequest } from "@/types/pagination.types";
import type { WalletDetails } from "../../models/wallet-details.schema";
import type { WalletSummary } from "../../models/wallet.schema";
import { toWalletDetails, toWalletSummary, type WalletRow } from "../mappers/wallet.mapper";

/** Soma dos lançamentos por conta, com sinal (DIR-DB-025, DIR-DB-049). Ligada na factory (DIR-ARQ-024). */
export type SumByBalance = (balanceIds: number[]) => Promise<Map<number, number>>;

const select = {
    id: true,
    name: true,
    createdAt: true,
    removedAt: true,
    appearance: { select: { icon: true, color: true } },
    movements: {
        take: 1,
        orderBy: { entry: { dueDate: "desc" as const } },
        where: { entry: { reversedBy: null, reversesEntryId: null } },
        select: { entry: { select: { dueDate: true } } },
    },
};

const orderBy = [{ name: "asc" as const }, { id: "asc" as const }];

export class WalletPrismaQueries {
    constructor(
        private readonly sumByBalance: SumByBalance,
        private readonly db: DbClient = prisma,
    ) {}

    listWalletsByContextId = async (
        contextId: number,
        pageRequest: PageRequest,
        filter?: BaseFilter,
    ): Promise<Page<WalletSummary>> => {
        const { search, archivedOnly } = filter ?? {};
        const unfiltered = {
            contextId,
            balanceType: "WALLET" as const,
            removedAt: archivedOnly ? { not: null } : null,
        };
        const where = {
            ...unfiltered,
            ...(search ? { name: { contains: search, mode: "insensitive" as const } } : {}),
        };
        const page = Math.max(1, Math.floor(pageRequest.page) || 1);
        const pageSize = Math.max(1, Math.floor(pageRequest.pageSize) || 10);

        const [rows, total, unfilteredTotal] = await Promise.all([
            this.db.balance.findMany({ where, select, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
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

    /** Todas as carteiras ativas, sem paginação, para seletores que mostram saldo. */
    listActiveWallets = async (contextId: number): Promise<WalletSummary[]> => {
        const rows = await this.db.balance.findMany({
            where: { contextId, balanceType: "WALLET", removedAt: null },
            select,
            orderBy,
        });
        return this.hydrate(rows);
    };

    /** Inclui arquivadas, com `isArchived` (DIR-ARQ-010). */
    findWalletById = async (id: number, contextId: number): Promise<WalletSummary | null> => {
        const row = await this.findRow(id, contextId);
        if (!row) return null;
        const [summary] = await this.hydrate([row]);
        return summary;
    };

    findWalletDetailsById = async (id: number, contextId: number): Promise<WalletDetails | null> => {
        const row = await this.findRow(id, contextId);
        if (!row) return null;
        const amounts = await this.sumByBalance([row.id]);
        return toWalletDetails(row, amounts.get(row.id) ?? 0);
    };

    private findRow = (id: number, contextId: number): Promise<WalletRow | null> => {
        return this.db.balance.findFirst({ where: { id, contextId, balanceType: "WALLET" }, select });
    };

    /** Montagem única do resumo: lista, seletor e busca por ID devolvem o mesmo item (DIR-ARQ-015). */
    private hydrate = async (rows: WalletRow[]): Promise<WalletSummary[]> => {
        const amounts = await this.sumByBalance(rows.map((row) => row.id));
        return rows.map((row) => toWalletSummary(row, amounts.get(row.id) ?? 0));
    };
}
