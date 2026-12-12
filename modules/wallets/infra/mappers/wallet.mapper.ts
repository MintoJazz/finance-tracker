import { Balance as PrismaBalance } from "@/prisma/generated/prisma/client";
import { WalletSummary } from "@/modules/wallets/models/wallet.schema";
import { WalletDetails } from "@/modules/wallets/models/wallet-details.schema";

export type WalletRow = PrismaBalance & {
    appearance: { icon: string | null; color: string | null } | null;
    movements: { entry: { dueDate: Date } }[];
};

export class WalletMapper {
    static toSummary(wallet: WalletRow, amount: number): WalletSummary {
        return {
            id: wallet.id,
            name: wallet.name,
            icon: wallet.appearance?.icon ?? null,
            color: wallet.appearance?.color ?? null,
            amount,
            lastActivityAt: wallet.movements[0]?.entry.dueDate ?? null,
            isArchived: wallet.removedAt !== null,
        };
    }

    static toDetails(wallet: WalletRow, amount: number): WalletDetails {
        return { ...WalletMapper.toSummary(wallet, amount), createdAt: wallet.createdAt };
    }
}
