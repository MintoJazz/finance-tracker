import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { NewRecurrence } from "../../models/recurrence-form.schema";
import type { RecurrenceEntity, RecurrenceRef } from "../../models/recurrence.schema";
import { buildAgreementCreate, toBalanceType } from "../mappers/recurrence-write.mapper";

/** Recorrência é uma conta a pagar ou a receber com contrato que se repete. */
const recurrenceWhere = (id: number, contextId: number) => ({
    id,
    contextId,
    balanceType: { in: ["PAYABLE" as const, "RECEIVABLE" as const] },
    agreement: { is: { frequency: { not: "ONCE" as const } } },
});

export class RecurrencePrismaRepository {
    constructor(private readonly db: DbClient = prisma) {}

    /** `Balance` + `Agreement` + regra de ciclo + valor inicial numa escrita só. */
    create = async (data: NewRecurrence): Promise<RecurrenceRef> => {
        return this.db.balance.create({
            data: {
                contextId: data.contextId,
                name: data.name.trim(),
                balanceType: toBalanceType(data.direction),
                parentId: data.subcategoryId,
                agreement: { create: buildAgreementCreate(data) },
            },
            select: { id: true, name: true },
        });
    };

    findByIdAndContextId = async (id: number, contextId: number): Promise<RecurrenceEntity | null> => {
        const balance = await this.db.balance.findFirst({
            where: recurrenceWhere(id, contextId),
            select: { id: true, name: true, balanceType: true, removedAt: true, agreement: { select: { isActive: true } } },
        });
        if (!balance?.agreement) return null;

        return {
            id: balance.id,
            name: balance.name,
            isArchived: balance.removedAt !== null,
            isActive: balance.agreement.isActive,
            direction: balance.balanceType === "RECEIVABLE" ? "CREDIT" : "DEBIT",
        };
    };

    update = async (id: number, contextId: number, data: { name: string; subcategoryId: number | null }): Promise<RecurrenceRef> => {
        return this.write(id, contextId, { name: data.name.trim(), parentId: data.subcategoryId });
    };

    archive = async (id: number, contextId: number): Promise<RecurrenceRef> => {
        return this.write(id, contextId, { removedAt: new Date() });
    };

    restore = async (id: number, contextId: number): Promise<RecurrenceRef> => {
        return this.write(id, contextId, { removedAt: null });
    };

    setActive = async (id: number, contextId: number, isActive: boolean): Promise<RecurrenceRef & { isActive: boolean }> => {
        const { name } = await this.require(id, contextId);
        await this.db.agreement.update({ where: { balanceId: id }, data: { isActive } });
        return { id, name, isActive };
    };

    private write = async (id: number, contextId: number, data: { name?: string; parentId?: number | null; removedAt?: Date | null }) => {
        const { balanceType } = await this.require(id, contextId);
        return this.db.balance.update({
            where: { id_contextId_balanceType: { id, contextId, balanceType } },
            data,
            select: { id: true, name: true },
        });
    };

    /** Garante que o Balance é uma recorrência do contexto antes de escrever. */
    private require = async (id: number, contextId: number) => {
        const found = await this.db.balance.findFirst({
            where: recurrenceWhere(id, contextId),
            select: { name: true, balanceType: true },
        });
        if (!found) throw new Error(`Recorrência id=${id} não encontrada no contexto.`);
        return found;
    };
}
