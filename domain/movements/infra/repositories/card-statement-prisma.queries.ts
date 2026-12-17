import type { Page, PageRequest } from "@/types/pagination.types";
import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import type {
    MovementListItem,
    MovementTypeOption,
} from "@/domain/movements/models/movement-list-item.schema";
import type { MovementStatementPrismaFetcher } from "./movement-statement-prisma.fetcher";
import type { CyclePeriodFinder } from "./link-periods";
import { resolveLinkPeriods } from "./link-periods";
import { searchableTypes, type StatementSearch } from "./statement-search";
import { buildTypeOptions } from "../mappers/statement-item.helpers";
import {
    CARD_TYPE_LABELS,
    CardStatementItemMapper,
} from "../mappers/card-statement-item.mapper";

/** Busca do extrato do cartão: período por competência (a fatura); um filtro por tipo que ele exibe. */
export const CARD_STATEMENT_SEARCH: StatementSearch = {
    dateBasis: "competence",
    typeFilters: {
        PURCHASE: (balanceId) => ({
            amount: { lt: 0 },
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
        SETTLEMENT: (balanceId) => ({
            amount: { gte: 0 },
            entry: {
                type: "SETTLEMENT",
                movements: {
                    some: {
                        balanceId: { not: balanceId },
                        balance: {
                            balanceType: { in: ["WALLET", "RESERVE"] },
                        },
                    },
                },
            },
        }),
        // Dívida que chega ao cartão vinda de uma obrigação (ex.: parcela de parcelamento em fatura).
        TRANSFER: (balanceId) => ({
            entry: {
                type: "TRANSFER",
                movements: {
                    some: {
                        balanceId: { not: balanceId },
                        balance: {
                            balanceType: { in: ["PAYABLE", "RECEIVABLE", "INSTALLMENT"] },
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

export class CardStatementPrismaQueries {
    constructor(
        private readonly fetcher: MovementStatementPrismaFetcher,
        private readonly periodFetcher: CyclePeriodFinder
    ) {}

    list = async (
        cardId: number,
        pageRequest: PageRequest,
        filter?: Partial<MovementEntryFilters>
    ): Promise<Page<MovementListItem>> => {
        const { rows, ...page } = await this.fetcher.fetch(
            cardId,
            CARD_STATEMENT_SEARCH,
            pageRequest,
            filter
        );
        const resolvePeriod = await resolveLinkPeriods(rows, this.periodFetcher);
        return {
            ...page,
            data: rows.map((row) => CardStatementItemMapper.toListItem(row, resolvePeriod)),
        };
    };

    typeOptions = (): MovementTypeOption[] => {
        return buildTypeOptions(searchableTypes(CARD_STATEMENT_SEARCH), CARD_TYPE_LABELS);
    };
}
