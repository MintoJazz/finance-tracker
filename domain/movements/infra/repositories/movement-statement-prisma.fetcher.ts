import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type {
    DateTimeFilter,
    EntryWhereInput,
    MovementWhereInput,
} from "@/prisma/generated/prisma/models";
import type {
    BalanceType as PrismaBalanceType,
    CycleFrequency as PrismaCycleFrequency,
    EntryType as PrismaEntryType,
    Movement as PrismaMovement,
    MovementDirection as PrismaMovementDirection,
} from "@/prisma/generated/prisma/client";
import type { PageRequest } from "@/types/pagination.types";
import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import { toTypeConditions, type StatementSearch } from "./statement-search";

interface StatementAppearance {
    icon: string | null;
    color: string | null;
}

/** Linha crua do extrato: a perna da conta exibida e as outras pernas do mesmo espaço. */
export type MovementStatementRow = PrismaMovement & {
    entry: {
        id: number;
        description: string;
        dueDate: Date;
        competanceDate: Date | null;
        type: PrismaEntryType;
        reversedBy: { id: number } | null;
        movements: Array<{
            id: number;
            balanceId: number;
            direction: PrismaMovementDirection;
            amount: number;
            balance: {
                id: number;
                name: string;
                balanceType: PrismaBalanceType;
                appearance: StatementAppearance | null;
                /** Só para saber se é um pontual, que não tem página. */
                agreement: { frequency: PrismaCycleFrequency } | null;
                /** Classificação da conta: de onde a aparência é herdada (DIR-ARQ-015). */
                parent: {
                    appearance: StatementAppearance | null;
                    parent: { appearance: StatementAppearance | null } | null;
                } | null;
            };
        }>;
    };
};

export interface MovementStatementRows {
    rows: MovementStatementRow[];
    total: number;
    unfilteredTotal: number;
    pageIndex: number;
    pageSize: number;
    pageCount: number;
}

const APPEARANCE_SELECT = { select: { icon: true, color: true } } as const;

/**
 * Mecânica de busca comum a todos os extratos (DIR-ARQ-013: composição na infra).
 *
 * Não tem porta e não projeta: devolve linhas cruas para as `*StatementQueries` de cada
 * contexto, que as projetam com o próprio mapper. Nunca deve ser chamado pela aplicação.
 */
export class MovementStatementPrismaFetcher {
    constructor(private readonly db: DbClient = prisma) {}

    fetch = async (
        balanceId: number,
        search: StatementSearch,
        pageRequest: PageRequest,
        filter?: Partial<MovementEntryFilters>
    ): Promise<MovementStatementRows> => {
        const where = this.buildWhere(balanceId, search, filter);
        // Incluir estornos amplia o extrato em vez de filtrar; sem isso o total passaria do geral
        const unfiltered = this.buildWhere(balanceId, search, { includeReversed: filter?.includeReversed });
        const { page, pageSize } = this.normalizePage(pageRequest);

        const [rows, total, unfilteredTotal] = await Promise.all([
            this.db.movement.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: {
                    entry: {
                        select: {
                            id: true,
                            description: true,
                            dueDate: true,
                            competanceDate: true,
                            type: true,
                            reversedBy: { select: { id: true } },
                            movements: {
                                where: {
                                    balanceId: { not: balanceId },
                                    // Cobrança tem pernas em dois espaços; as do outro não saem daqui (DIR-DB-003)
                                    balance: {
                                        financialContext: {
                                            balances: { some: { id: balanceId } },
                                        },
                                    },
                                },
                                orderBy: { id: "asc" },
                                select: {
                                    id: true,
                                    balanceId: true,
                                    direction: true,
                                    amount: true,
                                    balance: {
                                        select: {
                                            id: true,
                                            name: true,
                                            balanceType: true,
                                            appearance: APPEARANCE_SELECT,
                                            agreement: { select: { frequency: true } },
                                            parent: {
                                                select: {
                                                    appearance: APPEARANCE_SELECT,
                                                    parent: {
                                                        select: { appearance: APPEARANCE_SELECT },
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                orderBy: [{ entry: { dueDate: "desc" } }, { id: "desc" }],
            }),
            this.db.movement.count({ where }),
            this.db.movement.count({ where: unfiltered }),
        ]);

        return {
            rows,
            total,
            unfilteredTotal,
            pageIndex: page - 1,
            pageSize,
            pageCount: Math.ceil(total / pageSize) || 1,
        };
    };

    private normalizePage = (pageRequest: PageRequest): { page: number; pageSize: number } => {
        const rawPage = Number(pageRequest.page);
        const rawPageSize = Number(pageRequest.pageSize);
        return {
            page: !Number.isNaN(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1,
            pageSize:
                !Number.isNaN(rawPageSize) && rawPageSize > 0 ? Math.floor(rawPageSize) : 10,
        };
    };

    private buildWhere = (
        balanceId: number,
        search: StatementSearch,
        filter?: Partial<MovementEntryFilters>
    ): MovementWhereInput => {
        const entryWhere: EntryWhereInput = {};

        // Por padrão omite lançamentos estornados e os próprios estornos
        if (!filter?.includeReversed) {
            entryWhere.reversedBy = null;
            entryWhere.type = { not: "REVERSAL" };
        }

        if (filter?.q && filter.q.trim().length > 0) {
            entryWhere.description = { contains: filter.q.trim(), mode: "insensitive" };
        }

        if (filter?.from || filter?.to) {
            const dateFilter: DateTimeFilter<"Entry"> = {};
            if (filter.from) dateFilter.gte = new Date(`${filter.from}T00:00:00.000Z`);
            if (filter.to) dateFilter.lte = new Date(`${filter.to}T23:59:59.999Z`);

            if (search.dateBasis === "cash") {
                entryWhere.dueDate = dateFilter;
            } else {
                entryWhere.OR = [
                    { competanceDate: dateFilter },
                    { competanceDate: null, dueDate: dateFilter },
                ];
            }
        }

        const where: MovementWhereInput = { balanceId, entry: entryWhere };

        if (filter?.direction) {
            // O lado vem do sinal, como no mapper (DIR-DB-025)
            where.amount = filter.direction === "CREDIT" ? { gte: 0 } : { lt: 0 };
        }

        if (filter?.types && filter.types.length > 0) {
            const typeConditions = toTypeConditions(search, balanceId, filter.types);
            if (typeConditions.length > 0) {
                where.AND = [{ OR: typeConditions }];
            }
        }

        return where;
    };
}
