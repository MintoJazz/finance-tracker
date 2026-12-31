import { civilToUtcDate, toCivilString } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { BalanceWhereInput } from "@/prisma/generated/prisma/models";
import type { Page, PageRequest } from "@/types/pagination.types";
import type { RecurrenceFilters, RecurrenceSummary } from "../../models/recurrence.schema";
import { RecurrenceMapper, type PrismaRecurrenceRecord, type ToSubcategoryOption } from "../mappers/recurrence.mapper";

/** O que as consultas pedem a outros domínios, ligado na factory (DIR-ARQ-024, DEC-028). */
export type RecurrenceQueriesDeps = {
    findOverdueBalanceIds: (contextId: number, today: string) => Promise<number[]>;
    toSubcategoryOption: ToSubcategoryOption;
};

const include = {
    appearance: true,
    parent: {
        include: {
            appearance: true,
            // Categoria raiz (pai da subcategoria)
            parent: { include: { appearance: true } },
        },
    },
    agreement: {
        include: {
            rules: {
                orderBy: { effectiveFrom: "desc" as const },
            },
            amountEntries: {
                orderBy: { effectiveAt: "asc" as const },
            },
            // A versão vigente do meio de pagamento
            settlementRules: {
                orderBy: { effectiveFrom: "desc" as const },
                take: 1,
                include: { destination: { include: { appearance: true } } },
            },
        },
    },
};

const orderBy = [{ name: "asc" as const }, { id: "asc" as const }];

export class RecurrencePrismaQueries {
    constructor(
        private readonly deps: RecurrenceQueriesDeps,
        private readonly db: DbClient = prisma,
    ) {}

    /** Página de recorrências em aberto; o filtro e a contagem são do banco (DIR-ARQ-001). */
    listRecurrences = async (
        contextId: number,
        pageRequest: PageRequest,
        filter?: RecurrenceFilters,
    ): Promise<Page<RecurrenceSummary>> => {
        const today = new Date();
        const overdueIds = await this.findOverdueIds(contextId, today);
        const where = this.buildWhere(contextId, today, overdueIds, filter);
        const unfiltered = this.buildWhere(contextId, today, overdueIds, {
            active: "ALL",
            archivedOnly: filter?.archivedOnly,
        });
        const page = Math.max(1, Math.floor(pageRequest.page) || 1);
        const pageSize = Math.max(1, Math.floor(pageRequest.pageSize) || 10);

        const [rows, total, unfilteredTotal] = await Promise.all([
            this.db.balance.findMany({ where, include, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
            this.db.balance.count({ where }),
            this.db.balance.count({ where: unfiltered }),
        ]);

        return {
            data: this.toSummaries(rows, overdueIds, today),
            total,
            unfilteredTotal,
            pageIndex: page - 1,
            pageSize,
            pageCount: Math.ceil(total / pageSize),
        };
    };

    listArchivedRecurrences = async (contextId: number): Promise<RecurrenceSummary[]> => {
        const today = new Date();
        const overdueIds = await this.findOverdueIds(contextId, today);
        const where = this.buildWhere(contextId, today, overdueIds, { active: "ALL", archivedOnly: true });
        const rows = await this.db.balance.findMany({ where, include, orderBy });
        return this.toSummaries(rows, overdueIds, today);
    };

    /**
     * Todas as que ainda valem ou vão valer, sem paginação: a futura entra, a terminada não. `isEnabled` é o
     * interruptor gravado, e não o `isActive` do resumo, que é falso também antes do início.
     */
    listAllRecurrences = async (contextId: number): Promise<{ recurrence: RecurrenceSummary; isEnabled: boolean }[]> => {
        const today = new Date();
        const rows = await this.db.balance.findMany({
            where: {
                contextId,
                removedAt: null,
                balanceType: { in: ["PAYABLE", "RECEIVABLE"] },
                agreement: {
                    is: {
                        frequency: { not: "ONCE" },
                        OR: [{ endsAt: null }, { endsAt: { gte: civilToUtcDate(toCivilString(today)) } }],
                    },
                },
            },
            include,
            orderBy,
        });
        const summaries = this.toSummaries(rows, await this.findOverdueIds(contextId, today), today);
        return summaries.map((recurrence, index) => ({ recurrence, isEnabled: rows[index].agreement?.isActive ?? false }));
    };

    /** Inclui arquivadas e terminadas, com `isArchived` (DIR-ARQ-010). */
    findRecurrenceById = async (id: number, contextId: number): Promise<RecurrenceSummary | null> => {
        const row = await this.db.balance.findFirst({
            where: {
                id,
                contextId,
                balanceType: { in: ["PAYABLE", "RECEIVABLE"] },
                agreement: { is: { frequency: { not: "ONCE" } } },
            },
            include,
        });
        if (!row) return null;

        const today = new Date();
        const [summary] = this.toSummaries([row], await this.findOverdueIds(contextId, today), today);
        return summary;
    };

    private findOverdueIds = async (contextId: number, today: Date) =>
        new Set(await this.deps.findOverdueBalanceIds(contextId, toCivilString(today)));

    private toSummaries = (rows: unknown[], overdueIds: Set<number>, today: Date) =>
        (rows as PrismaRecurrenceRecord[]).map((row) =>
            RecurrenceMapper.toSummary(row, overdueIds.has(row.id), today, this.deps.toSubcategoryOption),
        );

    /** Contrato com data de fim fica fora da listagem. */
    private buildWhere(contextId: number, today: Date, overdueIds: Set<number>, filter?: RecurrenceFilters): BalanceWhereInput {
        const day = civilToUtcDate(toCivilString(today));
        const status = filter?.active;
        const running = status === "ACTIVE" || status === "OVERDUE";
        const conditions: BalanceWhereInput[] = [];

        if (status === "INACTIVE") {
            conditions.push({
                OR: [{ agreement: { is: { isActive: false } } }, { agreement: { is: { startsAt: { gt: day } } } }],
            });
        }
        if (status === "OVERDUE") conditions.push({ id: { in: [...overdueIds] } });
        if (status === "ACTIVE") conditions.push({ id: { notIn: [...overdueIds] } });

        const term = filter?.q?.trim();
        if (term) {
            conditions.push({
                OR: [
                    { name: { contains: term, mode: "insensitive" } },
                    { parent: { name: { contains: term, mode: "insensitive" } } },
                ],
            });
        }

        return {
            contextId,
            removedAt: filter?.archivedOnly ? { not: null } : null,
            balanceType:
                filter?.direction === "CREDIT"
                    ? "RECEIVABLE"
                    : filter?.direction === "DEBIT"
                      ? "PAYABLE"
                      : { in: ["PAYABLE", "RECEIVABLE"] },
            agreement: {
                is: {
                    frequency: filter?.frequency ?? { not: "ONCE" },
                    endsAt: null,
                    ...(running ? { isActive: true, startsAt: { lte: day } } : {}),
                },
            },
            AND: conditions,
        };
    }
}
