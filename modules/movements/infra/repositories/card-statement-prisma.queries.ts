import type { Page, PageRequest } from "@/types/pagination.types";
import type { MovementEntryFilters } from "@/modules/movements/models/movement-entry.schema";
import type {
    MovementListItem,
    MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";
import type { ICardStatementQueries } from "../../application/interfaces/card-statement-queries.interface";
import type { MovementStatementFetcher } from "../fetchers/movement-statement.fetcher";
import type { CyclePeriodPrismaFetcher } from "@/modules/cycles/infra/repositories/cycle-period-prisma.fetcher";
import { resolveLinkPeriods } from "../fetchers/link-periods";
import { searchableTypes, type StatementSearch } from "../fetchers/statement-search";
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
        SETTLEMENT: (balanceId) => ({
            direction: "CREDIT",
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

export class CardStatementPrismaQueries implements ICardStatementQueries {
    constructor(
        private readonly fetcher: MovementStatementFetcher,
        private readonly periodFetcher: CyclePeriodPrismaFetcher
    ) {}

    async list(
        cardId: number,
        pageRequest: PageRequest,
        filter?: Partial<MovementEntryFilters>
    ): Promise<Page<MovementListItem>> {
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
    }

    typeOptions(): MovementTypeOption[] {
        return buildTypeOptions(searchableTypes(CARD_STATEMENT_SEARCH), CARD_TYPE_LABELS);
    }
}
