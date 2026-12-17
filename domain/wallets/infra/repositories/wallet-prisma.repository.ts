import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { WalletEntity, WalletRef } from "../../models/wallet.schema";

export class WalletPrismaRepository {
    constructor(private readonly db: DbClient = prisma) {}

    create = async (data: { contextId: number; name: string }): Promise<WalletRef> => {
        return this.db.balance.create({
            data: { ...data, balanceType: "WALLET" },
            select: { id: true, name: true },
        });
    };

    findByIdAndContextId = async (id: number, contextId: number): Promise<WalletEntity | null> => {
        const wallet = await this.db.balance.findFirst({
            where: { id, contextId, balanceType: "WALLET" },
            select: { id: true, name: true, contextId: true, removedAt: true },
        });
        if (!wallet) return null;

        const { removedAt, ...rest } = wallet;
        return { ...rest, isArchived: removedAt !== null };
    };

    update = async (id: number, contextId: number, data: { name: string }): Promise<WalletRef> => {
        return this.write(id, contextId, { name: data.name });
    };

    archive = async (id: number, contextId: number): Promise<WalletRef> => {
        return this.write(id, contextId, { removedAt: new Date() });
    };

    restore = async (id: number, contextId: number): Promise<WalletRef> => {
        return this.write(id, contextId, { removedAt: null });
    };

    private write = (id: number, contextId: number, data: { name?: string; removedAt?: Date | null }) => {
        return this.db.balance.update({
            where: { id_contextId_balanceType: { id, contextId, balanceType: "WALLET" } },
            data,
            select: { id: true, name: true },
        });
    };
}
