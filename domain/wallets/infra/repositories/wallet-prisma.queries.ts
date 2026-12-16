import { prisma } from "@/lib/server/prisma";
import { BaseFilter } from "@/types/filters.types";
import { IWalletQueries } from "@/modules/wallets/application/interfaces/wallet-queries.interface";
import {
    BalanceInclude,
    BalanceOrderByWithRelationInput,
    BalanceWhereInput,
} from "@/prisma/generated/prisma/models";
import { PageRequest, Page } from "@/types/pagination.types";
import type { IBalanceAmountQueries } from "@/modules/movements/application/interfaces/balance-amount-queries.interface";
import { BalanceAmountPrismaQueries } from "@/modules/movements/infra/repositories/balance-amount-prisma.queries";
import { WalletMapper, type WalletRow } from "../mappers/wallet.mapper";
import { WalletSummary } from "@/modules/wallets/models/wallet.schema";
import { WalletDetails } from "@/modules/wallets/models/wallet-details.schema";

export class WalletPrismaQueries implements IWalletQueries {
    constructor(
        private readonly amountQueries: IBalanceAmountQueries = new BalanceAmountPrismaQueries()
    ) {}

    private static readonly include = {
        appearance: { select: { icon: true, color: true } },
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

    async listWalletsByContextId(
        contextId: number,
        pageRequest: PageRequest,
        filter?: BaseFilter
    ): Promise<Page<WalletSummary>> {
        const { search, archivedOnly } = filter ?? {};
        const where: BalanceWhereInput = {
            contextId,
            balanceType: "WALLET",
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
                include: WalletPrismaQueries.include,
                orderBy: WalletPrismaQueries.orderBy,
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

    async listActiveWallets(contextId: number): Promise<WalletSummary[]> {
        const rows = await prisma.balance.findMany({
            where: { contextId, balanceType: "WALLET", removedAt: null },
            include: WalletPrismaQueries.include,
            orderBy: WalletPrismaQueries.orderBy,
        });
        return this.hydrate(rows);
    }

    async findWalletById(id: number, contextId: number): Promise<WalletSummary | null> {
        const row = await this.findRow(id, contextId);
        if (!row) return null;
        const [summary] = await this.hydrate([row]);
        return summary;
    }

    async findWalletDetailsById(id: number, contextId: number): Promise<WalletDetails | null> {
        const row = await this.findRow(id, contextId);
        if (!row) return null;
        const amounts = await this.amountQueries.sumByBalance([row.id]);
        return WalletMapper.toDetails(row, amounts.get(row.id) ?? 0);
    }

    private findRow(id: number, contextId: number): Promise<WalletRow | null> {
        return prisma.balance.findFirst({
            where: { id, contextId, balanceType: "WALLET" },
            include: WalletPrismaQueries.include,
        });
    }

    /** Montagem única do resumo: lista, seletor e busca por ID devolvem o mesmo item (DIR-ARQ-015). */
    private async hydrate(rows: WalletRow[]): Promise<WalletSummary[]> {
        const amounts = await this.amountQueries.sumByBalance(rows.map((row) => row.id));
        return rows.map((row) => WalletMapper.toSummary(row, amounts.get(row.id) ?? 0));
    }
}
