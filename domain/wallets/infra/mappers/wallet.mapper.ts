import { toCivilString } from "@/lib/civil-date";
import type { WalletDetails } from "../../models/wallet-details.schema";
import type { WalletSummary } from "../../models/wallet.schema";

export interface WalletRow {
    id: number;
    name: string;
    createdAt: Date;
    removedAt: Date | null;
    appearance: { icon: string | null; color: string | null } | null;
    movements: { entry: { dueDate: Date } }[];
}

export function toWalletSummary(wallet: WalletRow, amount: number): WalletSummary {
    const dueDate = wallet.movements[0]?.entry.dueDate;
    return {
        id: wallet.id,
        name: wallet.name,
        icon: wallet.appearance?.icon ?? null,
        color: wallet.appearance?.color ?? null,
        amount,
        lastActivityAt: dueDate ? toCivilString(dueDate) : null,
        isArchived: wallet.removedAt !== null,
    };
}

export function toWalletDetails(wallet: WalletRow, amount: number): WalletDetails {
    return { ...toWalletSummary(wallet, amount), createdAt: wallet.createdAt };
}
