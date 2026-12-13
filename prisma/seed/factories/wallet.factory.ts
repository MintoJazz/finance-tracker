/** Carteira ou reserva, com saldo inicial opcional lançado como ajuste no razão. */
import { BalanceType, EntryType, MovementDirection } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";
import { createDirectEntry } from "./entry.factory";
import type { ContextScope } from "./types";

export interface WalletInput {
  name: string;
  type?: BalanceType;
  isArchived?: boolean;
  createdAt?: string;
  initialBalance?: {
    amount: number;
    direction?: MovementDirection;
    date?: string;
  };
}

export function buildWallet(scope: ContextScope, input: WalletInput) {
  return {
    contextId: scope.contextId,
    name: input.name,
    balanceType: input.type ?? BalanceType.WALLET,
    createdAt: input.createdAt ? new Date(input.createdAt) : undefined,
    removedAt: input.isArchived ? new Date() : null,
  };
}

export async function createWallet(prisma: SeedPrisma, scope: ContextScope, input: WalletInput) {
  const wallet = await prisma.balance.create({ data: buildWallet(scope, input) });

  if (input.initialBalance && input.initialBalance.amount > 0) {
    await createDirectEntry(prisma, {
      balanceId: wallet.id,
      description: `Saldo Inicial - ${input.name}`,
      amount: input.initialBalance.amount,
      direction: input.initialBalance.direction ?? MovementDirection.CREDIT,
      type: EntryType.ADJUSTMENT,
      date: input.initialBalance.date,
    });
  }

  return wallet;
}

export async function createWallets(
  prisma: SeedPrisma,
  scope: ContextScope,
  inputs: WalletInput[]
) {
  const wallets = [];
  for (const input of inputs) wallets.push(await createWallet(prisma, scope, input));
  return wallets;
}
