import { MovementDomainError } from "@/domain/movements/core/movement-errors";
import type { EntryRecord, LiveEntry } from "@/domain/movements/models/entry.schema";
import { addCivilDays, civilToUtcDate, utcDateToCivil } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { toDirectEntryCreateData } from "../mappers/direct-entry-write.mapper";

export class MovementPrismaRepository {
    constructor(private readonly db: DbClient = prisma) {}

    /**
     * Grava o lançamento e seus movimentos numa chamada só. Todo saldo precisa ser do contexto e
     * estar ativo (`DIR-DB-003`, `DIR-DB-011`); o tipo de cada saldo é conferido por quem é o dono
     * dele, antes. Deve rodar na transação de quem monta a operação.
     */
    createEntry = async (contextId: number, entry: EntryRecord): Promise<{ id: number }> => {
        await this.assertAvailable(contextId, entry.movements.map((m) => m.balanceId));
        return this.db.entry.create({ data: toDirectEntryCreateData(entry), select: { id: true } });
    };

    /**
     * Reserva a conta até o fim da transação: outra transação que peça a mesma conta espera esta
     * terminar e só então lê o razão. Fora de uma transação não tem efeito.
     */
    lockBalance = async (contextId: number, balanceId: number): Promise<void> => {
        const rows = await this.db.$queryRaw<{ id: number }[]>`
            SELECT id FROM "Balance" WHERE id = ${balanceId} AND "contextId" = ${contextId} FOR UPDATE
        `;
        if (rows.length === 0) throw new MovementDomainError("A conta não existe neste espaço.", "BALANCE_NOT_FOUND");
    };

    /** Se a conta tem algum lançamento que ainda vale (`DIR-DB-049`). A dispensa de ciclo não conta: ela não tem valor nem categoria. */
    hasLiveEntries = async (balanceId: number, contextId: number): Promise<boolean> => {
        const entry = await this.db.entry.findFirst({
            where: {
                reversesEntryId: null,
                reversedBy: { is: null },
                movements: { some: { balanceId, balance: { contextId } } },
                NOT: { type: "ADJUSTMENT", movements: { every: { amount: 0 } } },
            },
            select: { id: true },
        });
        return entry !== null;
    };

    /**
     * Lançamentos da conta que ainda valem (`DIR-DB-049`), na ordem em que foram gravados. `period`
     * filtra pela competência (`DIR-DB-030`); `null` traz todos, para o contrato de ciclo único.
     */
    listLiveEntries = async (
        balanceId: number,
        contextId: number,
        period: { from: string; to: string } | null,
    ): Promise<LiveEntry[]> => {
        const range = period && { gte: civilToUtcDate(period.from), lt: civilToUtcDate(addCivilDays(period.to, 1)) };
        const rows = await this.db.entry.findMany({
            where: {
                reversesEntryId: null,
                reversedBy: { is: null },
                movements: { some: { balanceId, balance: { contextId } } },
                ...(range ? { OR: [{ competanceDate: range }, { competanceDate: null, dueDate: range }] } : {}),
            },
            select: {
                id: true,
                type: true,
                dueDate: true,
                competanceDate: true,
                movements: { select: { balanceId: true, amount: true }, orderBy: { id: "asc" } },
            },
            orderBy: { id: "asc" },
        });
        return rows.map(({ competanceDate, dueDate, ...row }) => ({
            ...row,
            competenceDate: utcDateToCivil(competanceDate ?? dueDate),
        }));
    };

    /** Os ajustes com valor que ainda valem nas contas, como a parte não detalhada das faturas de um cartão (`DIR-DB-028`). */
    listLiveAdjustments = async (contextId: number, balanceIds: number[]): Promise<LiveEntry[]> => {
        if (balanceIds.length === 0) return [];
        const rows = await this.db.entry.findMany({
            where: {
                type: "ADJUSTMENT",
                reversedBy: { is: null },
                movements: { some: { balanceId: { in: balanceIds }, balance: { contextId }, amount: { not: 0 } } },
            },
            select: { id: true, type: true, dueDate: true, competanceDate: true, movements: { select: { balanceId: true, amount: true } } },
            orderBy: { id: "asc" },
        });
        return rows.map(({ competanceDate, dueDate, ...row }) => ({ ...row, competenceDate: utcDateToCivil(competanceDate ?? dueDate) }));
    };

    /**
     * Estorna o lançamento com outro de sinais invertidos e as mesmas datas (`DIR-DB-029`); o original
     * não muda. Vale a mesma conferência de contas de `createEntry`.
     */
    createReversal = async (contextId: number, entryId: number): Promise<{ id: number }> => {
        const entry = await this.db.entry.findFirst({
            where: { id: entryId, reversesEntryId: null, reversedBy: { is: null } },
            include: { movements: { orderBy: { id: "asc" } } },
        });
        if (!entry) throw new MovementDomainError("O lançamento não existe ou já foi estornado.", "ENTRY_NOT_REVERSIBLE");
        await this.assertAvailable(contextId, entry.movements.map((m) => m.balanceId));

        return this.db.entry.create({
            data: {
                description: `Estorno: ${entry.description}`,
                type: "REVERSAL",
                reversesEntryId: entry.id,
                dueDate: entry.dueDate,
                competanceDate: entry.competanceDate,
                movements: {
                    create: entry.movements.map(({ balanceId, amount }) => ({
                        balanceId,
                        // Subtraído, e não negado: a dispensa de ciclo vale zero, e `-0` não é um inteiro comum.
                        amount: 0 - amount,
                        direction: -amount > 0 ? ("CREDIT" as const) : ("DEBIT" as const),
                    })),
                },
            },
            select: { id: true },
        });
    };

    /** Troca a descrição dos lançamentos da conta que ainda valem; valores, contas e datas não mudam. */
    renameLiveEntries = async (balanceId: number, contextId: number, description: string): Promise<void> => {
        await this.db.entry.updateMany({
            where: { reversesEntryId: null, reversedBy: { is: null }, movements: { some: { balanceId, balance: { contextId } } } },
            data: { description },
        });
    };

    /** Reaponta só a perna de categoria da provisão que ainda vale (`DIR-DB-048`); quem chama já conferiu a categoria. */
    reclassifyAccrual = async (contextId: number, entryId: number, categoryId: number): Promise<void> => {
        await this.db.movement.updateMany({
            where: {
                balance: { contextId, balanceType: "CATEGORY" },
                entry: { id: entryId, type: "ACCRUAL", reversesEntryId: null, reversedBy: { is: null } },
            },
            data: { balanceId: categoryId },
        });
    };

    private assertAvailable = async (contextId: number, balanceIds: number[]): Promise<void> => {
        const ids = [...new Set(balanceIds)];
        const available = await this.db.balance.count({ where: { id: { in: ids }, contextId, removedAt: null } });
        if (available !== ids.length) {
            throw new MovementDomainError("Alguma das contas do lançamento não existe ou está arquivada neste espaço.", "BALANCE_NOT_AVAILABLE");
        }
    };
}
