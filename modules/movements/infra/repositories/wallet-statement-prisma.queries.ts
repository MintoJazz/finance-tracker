import type { Page, PageRequest } from "@/types/pagination.types";
import type { MovementEntryFilters } from "@/modules/movements/models/movement-entry.schema";
import type {
    MovementListItem,
    MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";
import type { IWalletStatementQueries } from "../../application/interfaces/wallet-statement-queries.interface";
import type { MovementStatementFetcher } from "../fetchers/movement-statement.fetcher";
import type { CyclePeriodPrismaFetcher } from "@/modules/cycles/infra/repositories/cycle-period-prisma.fetcher";
import { resolveLinkPeriods } from "../fetchers/link-periods";
import { searchableTypes, type StatementSearch } from "../fetchers/statement-search";
import { buildTypeOptions } from "../mappers/statement-item.helpers";
import {
    WALLET_TYPE_LABELS,
    WalletStatementItemMapper,
} from "../mappers/wallet-statement-item.mapper";

/** Busca do extrato da carteira: período por data de caixa; um filtro por tipo que ela exibe. */
export const WALLET_STATEMENT_SEARCH: StatementSearch = {
    dateBasis: "cash",
    typeFilters: {
        INCOME: () => ({
            direction: "CREDIT",
            entry: {
                type: { in: ["DIRECT", "ACCRUAL", "CLAIM_OPENING"] },
            },
        }),
        EXPENSE: (balanceId) => ({
            direction: "DEBIT",
            entry: {
                type: { in: ["DIRECT", "ACCRUAL"] },
                movements: {
                    some: {
                        balanceId: { not: balanceId },
                        balance: { balanceType: "CATEGORY" },
                    },
                },
            },
        }),
        TRANSFER: (balanceId) => ({
            entry: {
                type: "TRANSFER",
                movements: {
                    some: {
                        balanceId: { not: balanceId },
                        balance: { balanceType: { in: ["WALLET", "RESERVE"] } },
                    },
                },
            },
        }),
        SETTLEMENT: (balanceId) => ({
            entry: {
                type: { in: ["SETTLEMENT", "CLAIM_PAYMENT", "CLAIM_RECEIPT"] },
                movements: {
                    some: {
                        balanceId: { not: balanceId },
                        balance: {
                            balanceType: { in: ["CREDIT", "PAYABLE", "RECEIVABLE"] },
                        },
                    },
                },
            },
        }),
        ADJUSTMENT: () => ({
            entry: { type: "ADJUSTMENT" },
        }),
        REVERSAL: () => ({
            entry: { type: "REVERSAL" },
        }),
    },
};

export class WalletStatementPrismaQueries implements IWalletStatementQueries {
    constructor(
        private readonly fetcher: MovementStatementFetcher,
        private readonly periodFetcher: CyclePeriodPrismaFetcher
    ) {}

    async list(
        walletId: number,
        pageRequest: PageRequest,
        filter?: Partial<MovementEntryFilters>
    ): Promise<Page<MovementListItem>> {
        const { rows, ...page } = await this.fetcher.fetch(
            walletId,
            WALLET_STATEMENT_SEARCH,
            pageRequest,
            filter
        );
        const resolvePeriod = await resolveLinkPeriods(rows, this.periodFetcher);
        return {
            ...page,
            data: rows.map((row) => WalletStatementItemMapper.toListItem(row, resolvePeriod)),
        };
    }

    typeOptions(): MovementTypeOption[] {
        return buildTypeOptions(searchableTypes(WALLET_STATEMENT_SEARCH), WALLET_TYPE_LABELS);
    }
}
